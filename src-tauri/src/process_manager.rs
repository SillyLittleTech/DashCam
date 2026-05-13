use serde::{Deserialize, Serialize};
use std::{
  collections::HashMap,
  io::{BufRead, BufReader},
  process::{Child, Command, Stdio},
  thread,
  time::Duration,
};
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone, Serialize)]
#[serde(tag = "state")]
pub enum ProcessStatus {
  #[serde(rename = "idle")]
  Idle,
  #[serde(rename = "starting")]
  Starting,
  #[serde(rename = "running")]
  Running { pid: u32 },
  #[serde(rename = "stopping")]
  Stopping,
  #[serde(rename = "restarting")]
  Restarting,
  #[serde(rename = "failed")]
  Failed { message: String },
}

#[derive(Debug, Clone, Serialize)]
pub struct ProcessSnapshot {
  pub outletId: String,
  pub status: ProcessStatus,
  pub lastExitCode: Option<i32>,
  pub log: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct StartArgs {
  pub outletId: String,
  pub argv: Vec<String>,
  pub cwd: Option<String>,
  pub env: Option<HashMap<String, String>>,
  pub projectRoot: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct RestartArgs {
  pub outletId: String,
  pub argv: Vec<String>,
  pub cwd: Option<String>,
  pub env: Option<HashMap<String, String>>,
  pub projectRoot: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct StopArgs {
  pub outletId: String,
  pub force: Option<bool>,
}

struct ManagedProcess {
  child: Child,
  last_exit: Option<i32>,
  log: String,
  status: ProcessStatus,
}

pub struct ProcessManager {
  procs: HashMap<String, ManagedProcess>,
}

impl ProcessManager {
  pub fn new() -> Self {
    Self {
      procs: HashMap::new(),
    }
  }

  pub fn start(&mut self, app: AppHandle, args: StartArgs) -> Result<(), String> {
    if args.argv.is_empty() {
      return Err("argv must not be empty".into());
    }

    // If an existing process is running, no-op.
    if let Some(existing) = self.procs.get(&args.outletId) {
      if matches!(existing.status, ProcessStatus::Running { .. } | ProcessStatus::Starting) {
        return Ok(());
      }
    }

    let mut cmd = Command::new(&args.argv[0]);
    if args.argv.len() > 1 {
      cmd.args(&args.argv[1..]);
    }

    let cwd = args.cwd.or(args.projectRoot);
    if let Some(cwd) = cwd.as_ref() {
      cmd.current_dir(cwd);
    }

    if let Some(env) = args.env.as_ref() {
      cmd.envs(env);
    }

    cmd.stdout(Stdio::piped()).stderr(Stdio::piped());

    let mut child = cmd.spawn().map_err(|e| format!("failed to spawn: {e}"))?;
    let pid = child.id();

    let outlet_id = args.outletId.clone();
    let mut managed = ManagedProcess {
      child,
      last_exit: None,
      log: String::new(),
      status: ProcessStatus::Running { pid },
    };

    // Stream logs in background threads.
    if let Some(stdout) = managed.child.stdout.take() {
      let app2 = app.clone();
      let outlet2 = outlet_id.clone();
      thread::spawn(move || {
        let reader = BufReader::new(stdout);
        for line in reader.lines().flatten() {
          let _ = app2.emit(
            "dashcam://process/log",
            ProcessLogEvent {
              outletId: outlet2.clone(),
              chunk: format!("{line}\n"),
            },
          );
        }
      });
    }

    if let Some(stderr) = managed.child.stderr.take() {
      let app2 = app.clone();
      let outlet2 = outlet_id.clone();
      thread::spawn(move || {
        let reader = BufReader::new(stderr);
        for line in reader.lines().flatten() {
          let _ = app2.emit(
            "dashcam://process/log",
            ProcessLogEvent {
              outletId: outlet2.clone(),
              chunk: format!("⚠️ {line}\n"),
            },
          );
        }
      });
    }

    // Termination watcher thread: wait and emit snapshot update.
    {
      let app2 = app.clone();
      let outlet2 = outlet_id.clone();
      let pid2 = pid;
      thread::spawn(move || {
        // This is a best-effort watcher; actual process state is authoritative in manager.
        let _ = app2.emit(
          "dashcam://process/snapshot",
          ProcessSnapshot {
            outletId: outlet2,
            status: ProcessStatus::Running { pid: pid2 },
            lastExitCode: None,
            log: String::new(),
          },
        );
      });
    }

    self.procs.insert(outlet_id, managed);
    self.emit_snapshot(&app, &args.outletId);

    Ok(())
  }

  pub fn stop(&mut self, app: AppHandle, args: StopArgs) -> Result<(), String> {
    {
      let Some(proc) = self.procs.get_mut(&args.outletId) else {
        return Ok(());
      };
      proc.status = ProcessStatus::Stopping;
    }
    self.emit_snapshot(&app, &args.outletId);

    // Escalation: try kill, then wait, then force kill if requested.
    let force = args.force.unwrap_or(true);

    // `Child::kill` is terminate on Unix and TerminateProcess on Windows.
    if let Some(proc) = self.procs.get_mut(&args.outletId) {
      let _ = proc.child.kill();
    }

    let deadline = std::time::Instant::now() + Duration::from_secs(2);
    while std::time::Instant::now() < deadline {
      let Some(proc) = self.procs.get_mut(&args.outletId) else {
        break;
      };
      match proc.child.try_wait() {
        Ok(Some(status)) => {
          proc.last_exit = status.code();
          proc.status = ProcessStatus::Idle;
          self.emit_snapshot(&app, &args.outletId);
          return Ok(());
        }
        Ok(None) => thread::sleep(Duration::from_millis(50)),
        Err(_) => break,
      }
    }

    if force {
      // Best effort: if still running, attempt again.
      if let Some(proc) = self.procs.get_mut(&args.outletId) {
        let _ = proc.child.kill();
      }
    }

    if let Some(proc) = self.procs.get_mut(&args.outletId) {
      if let Ok(Some(status)) = proc.child.try_wait() {
        proc.last_exit = status.code();
        proc.status = ProcessStatus::Idle;
      } else {
        proc.status = ProcessStatus::Failed {
          message: "process did not exit after stop".into(),
        };
      }
    }

    self.emit_snapshot(&app, &args.outletId);
    Ok(())
  }

  pub fn restart(&mut self, app: AppHandle, args: RestartArgs) -> Result<(), String> {
    // Stop if exists, then start again.
    let _ = self.stop(
      app.clone(),
      StopArgs {
        outletId: args.outletId.clone(),
        force: Some(true),
      },
    );

    self.start(
      app,
      StartArgs {
        outletId: args.outletId,
        argv: args.argv,
        cwd: args.cwd,
        env: args.env,
        projectRoot: args.projectRoot,
      },
    )
  }

  fn emit_snapshot(&self, app: &AppHandle, outlet_id: &str) {
    let snap = if let Some(p) = self.procs.get(outlet_id) {
      ProcessSnapshot {
        outletId: outlet_id.to_string(),
        status: p.status.clone(),
        lastExitCode: p.last_exit,
        log: p.log.clone(),
      }
    } else {
      ProcessSnapshot {
        outletId: outlet_id.to_string(),
        status: ProcessStatus::Idle,
        lastExitCode: None,
        log: String::new(),
      }
    };
    let _ = app.emit("dashcam://process/snapshot", snap);
  }
}

#[derive(Debug, Clone, Serialize)]
struct ProcessLogEvent {
  outletId: String,
  chunk: String,
}

