use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager, WindowEvent};

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct AppPreferences {
    pub theme: Option<String>,
    pub palette: Option<String>,
    pub sidebar_open: Option<bool>,
    pub view_mode: Option<String>,
    pub sort: Option<String>,
    pub window_width: Option<u32>,
    pub window_height: Option<u32>,
    pub window_maximized: Option<bool>,
}

fn prefs_file_path(app: &AppHandle) -> Option<PathBuf> {
    app.path()
        .app_data_dir()
        .ok()
        .map(|dir| dir.join("preferences.json"))
}

fn read_prefs_from_disk(app: &AppHandle) -> AppPreferences {
    let Some(path) = prefs_file_path(app) else {
        return AppPreferences::default();
    };
    fs::read_to_string(path)
        .ok()
        .and_then(|raw| serde_json::from_str::<AppPreferences>(&raw).ok())
        .unwrap_or_default()
}

fn write_prefs_to_disk(app: &AppHandle, prefs: &AppPreferences) {
    let Some(path) = prefs_file_path(app) else {
        return;
    };
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if let Ok(json) = serde_json::to_string_pretty(prefs) {
        let _ = fs::write(path, json);
    }
}

/// Trim Windows process working set when idle or minimized to keep RAM low.
#[cfg(target_os = "windows")]
fn trim_process_working_set() {
    extern "system" {
        fn GetCurrentProcess() -> isize;
        fn SetProcessWorkingSetSize(
            h_process: isize,
            dw_minimum_working_set_size: usize,
            dw_maximum_working_set_size: usize,
        ) -> i32;
    }
    unsafe {
        let proc = GetCurrentProcess();
        let _ = SetProcessWorkingSetSize(proc, usize::MAX, usize::MAX);
    }
}

#[cfg(not(target_os = "windows"))]
fn trim_process_working_set() {}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), String> {
    let trimmed = url.trim();
    if !trimmed.starts_with("https://") && !trimmed.starts_with("http://") {
        return Err("Only http:// or https:// URLs are supported".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        std::process::Command::new("cmd")
            .args(["/C", "start", "", trimmed])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| e.to_string())?;
    }

    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(trimmed)
            .spawn()
            .map_err(|e| e.to_string())?;
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        std::process::Command::new("xdg-open")
            .arg(trimmed)
            .spawn()
            .map_err(|e| e.to_string())?;
    }

    Ok(())
}

#[tauri::command]
fn trim_memory() {
    trim_process_working_set();
}

#[tauri::command]
fn load_preferences(app: AppHandle) -> AppPreferences {
    read_prefs_from_disk(&app)
}

#[tauri::command]
fn save_preferences(app: AppHandle, prefs: AppPreferences) {
    let mut current = read_prefs_from_disk(&app);
    if prefs.theme.is_some() {
        current.theme = prefs.theme;
    }
    if prefs.palette.is_some() {
        current.palette = prefs.palette;
    }
    if prefs.sidebar_open.is_some() {
        current.sidebar_open = prefs.sidebar_open;
    }
    if prefs.view_mode.is_some() {
        current.view_mode = prefs.view_mode;
    }
    if prefs.sort.is_some() {
        current.sort = prefs.sort;
    }
    write_prefs_to_disk(&app, &current);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            open_external_url,
            trim_memory,
            load_preferences,
            save_preferences
        ])
        .setup(|app| {
            let prefs = read_prefs_from_disk(app.handle());
            if let Some(window) = app.get_webview_window("main") {
                if let (Some(w), Some(h)) = (prefs.window_width, prefs.window_height) {
                    if w >= 900 && h >= 640 {
                        let _ = window.set_size(tauri::Size::Logical(tauri::LogicalSize {
                            width: f64::from(w),
                            height: f64::from(h),
                        }));
                    }
                }
                if prefs.window_maximized.unwrap_or(false) {
                    let _ = window.maximize();
                }
            }
            Ok(())
        })
        .on_window_event(|window, event| match event {
            WindowEvent::Focused(false) => {
                trim_process_working_set();
            }
            WindowEvent::Resized(_) => {
                if window.is_minimized().unwrap_or(false) {
                    trim_process_working_set();
                }
            }
            WindowEvent::CloseRequested { .. } => {
                let app = window.app_handle();
                let mut prefs = read_prefs_from_disk(app);
                prefs.window_maximized = Some(window.is_maximized().unwrap_or(false));
                if !prefs.window_maximized.unwrap_or(false) {
                    if let Ok(size) = window.inner_size() {
                        let scale = window.scale_factor().unwrap_or(1.0);
                        prefs.window_width = Some((f64::from(size.width) / scale).round() as u32);
                        prefs.window_height = Some((f64::from(size.height) / scale).round() as u32);
                    }
                }
                write_prefs_to_disk(app, &prefs);
            }
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("error while running CurioTab");
}
