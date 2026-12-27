//! FocusDesk als Windows-Programm: die Oberfläche der Webseite in einem eigenen Fenster,
//! dazu Titelleiste, Taskleiste und Benachrichtigungen von Windows.

// Sonst stünde hinter dem Fenster eine leere Konsole.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod native;

use tauri::webview::{DownloadEvent, PageLoadEvent};
use tauri::window::{ProgressBarState, ProgressBarStatus};
use tauri::{Manager, Theme, Url, UserAttentionType, WebviewWindow, WebviewWindowBuilder};
use tauri_plugin_window_state::StateFlags;

/// Farbe der Titelleiste. Ohne `theme` folgt sie der Einstellung von Windows.
#[tauri::command]
fn title_bar(window: WebviewWindow, theme: Option<Theme>, color: &str) -> tauri::Result<()> {
    window.set_theme(theme)?;
    native::paint_title_bar(window.hwnd()?, color);
    Ok(())
}

/// Fortschritt der Runde am Symbol in der Taskleiste.
#[tauri::command]
fn progress(window: WebviewWindow, percent: Option<u64>, paused: bool) -> tauri::Result<()> {
    let status = match percent {
        None => ProgressBarStatus::None,
        Some(_) if paused => ProgressBarStatus::Paused,
        Some(_) => ProgressBarStatus::Normal,
    };
    window.set_progress_bar(ProgressBarState {
        status: Some(status),
        progress: percent,
    })
}

/// Meldet sich über Windows, außer man hat FocusDesk gerade vor sich.
#[tauri::command]
fn announce(window: WebviewWindow, text: &str) -> tauri::Result<()> {
    if native::is_in_front(window.hwnd()?) {
        return Ok(());
    }
    window.request_user_attention(Some(UserAttentionType::Informational))?;
    let app_id = window.config().identifier.clone();
    // Sind Benachrichtigungen in Windows ausgeschaltet, bleibt es beim blinkenden Symbol.
    let _ = native::toast(&app_id, text, move || bring_to_front(&window));
    Ok(())
}

#[tauri::command]
fn toggle_fullscreen(window: WebviewWindow) -> tauri::Result<()> {
    window.set_fullscreen(!window.is_fullscreen()?)
}

fn bring_to_front(window: &WebviewWindow) {
    let _ = window.unminimize();
    let _ = window.set_focus();
}

/// Im Fenster läuft nur FocusDesk selbst. Alle anderen Adressen öffnet der Browser.
fn stays_inside(url: &Url) -> bool {
    let own = url
        .host_str()
        .is_none_or(|host| host == "localhost" || host.ends_with(".localhost"));
    if !own {
        let _ = open::that_detached(url.as_str());
    }
    own
}

fn main() {
    let context = tauri::generate_context!();
    native::report_crashes();
    native::set_app_id(&context.config().identifier);

    tauri::Builder::default()
        // Ein zweiter Start holt das offene Fenster nach vorn, statt eine zweite Uhr laufen zu lassen.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                bring_to_front(&window);
            }
        }))
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED)
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            title_bar,
            progress,
            announce,
            toggle_fullscreen
        ])
        .setup(|app| {
            let window = app.config().app.windows[0].clone();
            WebviewWindowBuilder::from_config(app, &window)?
                .on_navigation(stays_inside)
                // Die Restzeit steht damit auch in der Taskleiste.
                .on_document_title_changed(|window, title| {
                    let _ = window.set_title(&title);
                })
                // Anders als ein Browser zeigt das Fenster Downloads nicht an, das übernimmt FocusDesk.
                .on_download(|webview, event| {
                    if let DownloadEvent::Finished { success, .. } = event {
                        let _ = webview.eval(format!(
                            "dispatchEvent(new CustomEvent('download', {{ detail: {success} }}))"
                        ));
                    }
                    true
                })
                // Das Fenster erscheint erst mit fertigem Bild, sonst blitzt es weiß auf.
                .on_page_load(|window, load| {
                    if load.event() == PageLoadEvent::Finished {
                        let _ = window.show();
                    }
                })
                .build()?;
            Ok(())
        })
        .run(context)
        .expect("FocusDesk konnte nicht starten");
}
