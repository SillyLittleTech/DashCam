#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod process_manager;
mod webview_windows;

use process_manager::{ProcessManager, RestartArgs, StartArgs, StopArgs};
use std::sync::Mutex;
use tauri::{Manager, State};

struct AppState {
  process_manager: Mutex<ProcessManager>,
}

#[tauri::command]
fn start_process(state: State<'_, AppState>, app: tauri::AppHandle, args: StartArgs) -> Result<(), String> {
  state
    .process_manager
    .lock()
    .map_err(|_| "process manager lock poisoned".to_string())?
    .start(app, args)
}

#[tauri::command]
fn stop_process(state: State<'_, AppState>, app: tauri::AppHandle, args: StopArgs) -> Result<(), String> {
  state
    .process_manager
    .lock()
    .map_err(|_| "process manager lock poisoned".to_string())?
    .stop(app, args)
}

#[tauri::command]
fn restart_process(
  state: State<'_, AppState>,
  app: tauri::AppHandle,
  args: RestartArgs,
) -> Result<(), String> {
  state
    .process_manager
    .lock()
    .map_err(|_| "process manager lock poisoned".to_string())?
    .restart(app, args)
}

#[tauri::command]
fn open_webview_window(app: tauri::AppHandle, outlet_id: String, url: String) -> Result<(), String> {
  webview_windows::open_webview_window(app, outlet_id, url)
}

#[tauri::command]
fn open_outlet_window(app: tauri::AppHandle, outletId: String, title: Option<String>) -> Result<(), String> {
  let label = format!("outlet_{outletId}");
  if let Some(existing) = app.get_webview_window(&label) {
    let _ = existing.set_focus();
    return Ok(());
  }

  let route = format!("index.html#/outlet?id={}", outletId);
  let win = tauri::WebviewWindowBuilder::new(&app, label, tauri::WebviewUrl::App(route.into()))
    .title(title.unwrap_or_else(|| "DashCam Outlet".to_string()))
    .inner_size(900.0, 640.0)
    .resizable(true)
    .build()
    .map_err(|e| e.to_string())?;

  #[cfg(debug_assertions)]
  {
    let _ = win.open_devtools();
  }

  Ok(())
}

#[tauri::command]
fn apply_window_settings(
  window: tauri::WebviewWindow,
  alwaysOnTop: bool,
  pinToTop: bool,
) -> Result<(), String> {
  window
    .set_always_on_top(alwaysOnTop)
    .map_err(|e| e.to_string())?;

  if pinToTop {
    if let Ok(pos) = window.outer_position() {
      let x = pos.x;
      let _ = window.set_position(tauri::Position::Physical(tauri::PhysicalPosition { x, y: 0 }));
    }
  }
  Ok(())
}

fn main() {
  tauri::Builder::default()
    .setup(|app| {
      app.manage(AppState {
        process_manager: Mutex::new(ProcessManager::new()),
      });
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      start_process,
      stop_process,
      restart_process,
      open_webview_window,
      open_outlet_window,
      apply_window_settings
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

