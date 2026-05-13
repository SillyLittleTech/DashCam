import React from "react";
import type { TerminalOutletDefinition } from "../types";
import { useDashboardStore } from "../store";
import { openOutletWindow, restartProcess, startProcess, stopProcess } from "../tauri";

function pillClass(state: string) {
  if (state === "running") return "statusPill pillOk";
  if (state === "starting" || state === "restarting" || state === "stopping")
    return "statusPill pillWarn";
  if (state === "failed") return "statusPill pillErr";
  return "statusPill";
}

export function TerminalOutlet(props: { outlet: TerminalOutletDefinition; projectRoot: string }) {
  const snap = useDashboardStore((s) => s.processes[props.outlet.id]);

  const status = snap?.status ?? { state: "idle" as const };
  const isRunning = status.state === "running";

  async function onStart() {
    const btn = props.outlet.buttons.start;
    await startProcess({
      outletId: props.outlet.id,
      argv: btn.argv,
      cwd: btn.cwd,
      env: btn.env,
      projectRoot: props.projectRoot
    });
  }

  async function onStop() {
    await stopProcess({ outletId: props.outlet.id, force: true });
  }

  async function onRestart() {
    const btn = props.outlet.buttons.start;
    await restartProcess({
      outletId: props.outlet.id,
      argv: btn.argv,
      cwd: btn.cwd,
      env: btn.env,
      projectRoot: props.projectRoot
    });
  }

  async function onPopOut() {
    await openOutletWindow({ outletId: props.outlet.id, title: props.outlet.title });
  }

  return (
    <>
      <div className="tileHeader">
        <div>
          <div className="tileTitle">{props.outlet.title}</div>
          <div className="tileDesc">{props.outlet.description ?? "Run a command and watch logs."}</div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button className="button" onClick={onPopOut}>
            Pop out
          </button>
          <div className={pillClass(status.state)}>{status.state}</div>
        </div>
      </div>
      <div className="tileBody">
        <div className="buttonRow">
          <button className="button buttonPrimary" onClick={onStart} disabled={isRunning}>
            Start
          </button>
          <button className="button" onClick={onStop} disabled={!isRunning}>
            Stop
          </button>
          <button className="button" onClick={onRestart}>
            Restart
          </button>
        </div>
        <div className="logBox">{snap?.log?.trim() ? snap.log : "Logs will appear here."}</div>
        <div className="muted">
          {typeof snap?.lastExitCode === "number"
            ? `Last exit status: ${snap.lastExitCode}`
            : "No exits recorded yet."}
        </div>
      </div>
    </>
  );
}

