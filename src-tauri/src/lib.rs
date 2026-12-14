use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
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

/// Trim Windows working set for CurioTab and all child WebView2 processes.
#[cfg(target_os = "windows")]
fn trim_process_tree_working_set() {
    use std::collections::HashSet;
    use std::mem::size_of;

    const TH32CS_SNAPPROCESS: u32 = 0x00000002;
    const PROCESS_SET_QUOTA: u32 = 0x0100;
    const PROCESS_QUERY_LIMITED_INFORMATION: u32 = 0x1000;
    const INVALID_HANDLE_VALUE: isize = -1;

    #[repr(C)]
    struct ProcessEntry32W {
        dw_size: u32,
        cnt_usage: u32,
        th32_process_id: u32,
        th32_default_heap_id: usize,
        th32_module_id: u32,
        cnt_threads: u32,
        th32_parent_process_id: u32,
        pc_pri_class_base: i32,
        dw_flags: u32,
        sz_exe_file: [u16; 260],
    }

    extern "system" {
        fn GetCurrentProcess() -> isize;
        fn GetCurrentProcessId() -> u32;
        fn SetProcessWorkingSetSize(
            h_process: isize,
            dw_minimum_working_set_size: usize,
            dw_maximum_working_set_size: usize,
        ) -> i32;
        fn CreateToolhelp32Snapshot(dw_flags: u32, th32_process_id: u32) -> isize;
        fn Process32FirstW(h_snapshot: isize, lppe: *mut ProcessEntry32W) -> i32;
        fn Process32NextW(h_snapshot: isize, lppe: *mut ProcessEntry32W) -> i32;
        fn OpenProcess(dw_desired_access: u32, b_inherit_handle: i32, dw_process_id: u32) -> isize;
        fn CloseHandle(h_object: isize) -> i32;
    }

    unsafe {
        let current_proc = GetCurrentProcess();
        let _ = SetProcessWorkingSetSize(current_proc, usize::MAX, usize::MAX);

        let root_pid = GetCurrentProcessId();
        let snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snapshot == INVALID_HANDLE_VALUE || snapshot == 0 {
            return;
        }

        let mut pairs: Vec<(u32, u32)> = Vec::new();
        let mut entry = ProcessEntry32W {
            dw_size: size_of::<ProcessEntry32W>() as u32,
            cnt_usage: 0,
            th32_process_id: 0,
            th32_default_heap_id: 0,
            th32_module_id: 0,
            cnt_threads: 0,
            th32_parent_process_id: 0,
            pc_pri_class_base: 0,
            dw_flags: 0,
            sz_exe_file: [0; 260],
        };

        if Process32FirstW(snapshot, &mut entry) != 0 {
            loop {
                pairs.push((entry.th32_process_id, entry.th32_parent_process_id));
                if Process32NextW(snapshot, &mut entry) == 0 {
                    break;
                }
            }
        }
        CloseHandle(snapshot);

        // Collect all descendant PIDs (WebView2 renderer, GPU, network, utility processes)
        let mut tree_pids: HashSet<u32> = HashSet::new();
        tree_pids.insert(root_pid);
        let mut added = true;
        while added {
            added = false;
            for &(pid, ppid) in &pairs {
                if tree_pids.contains(&ppid) && !tree_pids.contains(&pid) {
                    tree_pids.insert(pid);
                    added = true;
                }
            }
        }

        for pid in tree_pids {
            if pid == root_pid {
                continue;
            }
            let h = OpenProcess(PROCESS_SET_QUOTA | PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
            if h != 0 {
                let _ = SetProcessWorkingSetSize(h, usize::MAX, usize::MAX);
                CloseHandle(h);
            }
        }
    }
}

#[cfg(not(target_os = "windows"))]
fn trim_process_tree_working_set() {}

fn dir_size_bytes(path: &Path) -> u64 {
    let mut total = 0u64;
    if let Ok(entries) = fs::read_dir(path) {
        for entry in entries.flatten() {
            let p = entry.path();
            if p.is_dir() {
                total = total.saturating_add(dir_size_bytes(&p));
            } else if let Ok(meta) = entry.metadata() {
                total = total.saturating_add(meta.len());
            }
        }
    }
    total
}

/// Remove oversized WebView2 temp/cache folders if they exceed 8 MiB.
fn prune_webview_temp_cache(app: &AppHandle, force: bool) {
    let Ok(local_dir) = app.path().app_local_data_dir() else {
        return;
    };
    let ebwebview_default = local_dir.join("EBWebView").join("Default");
    if !ebwebview_default.exists() {
        return;
    }

    let cache_dirs = ["Cache", "Code Cache", "GPUCache", "DawnGraphiteCache", "DawnWebGPUCache"];
    const MAX_CACHE_BYTES: u64 = 8 * 1024 * 1024;

    for name in cache_dirs {
        let dir = ebwebview_default.join(name);
        if dir.exists() && (force || dir_size_bytes(&dir) > MAX_CACHE_BYTES) {
            let _ = fs::remove_dir_all(&dir);
        }
    }
}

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
fn trim_memory(app: AppHandle) {
    trim_process_tree_working_set();
    let app_clone = app.clone();
    std::thread::spawn(move || {
        prune_webview_temp_cache(&app_clone, false);
    });
}

#[tauri::command]
fn clear_temp_cache(app: AppHandle) {
    let app_clone = app.clone();
    std::thread::spawn(move || {
        prune_webview_temp_cache(&app_clone, true);
        trim_process_tree_working_set();
    });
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
            clear_temp_cache,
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
            let app_handle = app.handle().clone();
            std::thread::spawn(move || {
                prune_webview_temp_cache(&app_handle, false);
            });
            Ok(())
        })
        .on_window_event(|window, event| match event {
            WindowEvent::Focused(false) => {
                trim_process_tree_working_set();
            }
            WindowEvent::Resized(_) => {
                if window.is_minimized().unwrap_or(false) {
                    trim_process_tree_working_set();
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
                prune_webview_temp_cache(app, false);
            }
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("error while running CurioTab");
}
