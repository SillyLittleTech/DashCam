use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

pub fn open_webview_window(app: AppHandle, outlet_id: String, url: String) -> Result<(), String> {
  let label = format!("webview_{outlet_id}");
  if let Some(existing) = app.get_webview_window(&label) {
    let _ = existing.set_focus();
    return Ok(());
  }

  let parsed = tauri::Url::parse(&url).map_err(|e| e.to_string())?;
  let win = WebviewWindowBuilder::new(&app, label, WebviewUrl::External(parsed))
    .title("DashCam Webview")
    .inner_size(1100.0, 720.0)
    .resizable(true)
    .build()
    .map_err(|e| e.to_string())?;

  // devtools: enable in debug builds; some platforms ignore this in release.
  #[cfg(debug_assertions)]
  {
    let _ = win.open_devtools();
  }

  Ok(())
}

