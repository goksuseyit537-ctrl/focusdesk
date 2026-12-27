//! Was Tauri nicht mitbringt und Windows direkt gefragt werden muss.

use std::sync::Mutex;

use windows::Data::Xml::Dom::XmlDocument;
use windows::Foundation::TypedEventHandler;
use windows::UI::Notifications::{ToastNotification, ToastNotificationManager};
use windows::Win32::Foundation::{COLORREF, HWND};
use windows::Win32::Graphics::Dwm::{DWMWA_CAPTION_COLOR, DwmSetWindowAttribute};
use windows::Win32::UI::Shell::SetCurrentProcessExplicitAppUserModelID;
use windows::Win32::UI::WindowsAndMessaging::{
    GetForegroundWindow, MB_ICONERROR, MB_OK, MessageBoxW,
};
use windows::core::{HSTRING, Result, h, w};

/// Dieselbe Kennung trägt der Eintrag im Startmenü. So gehören Fenster, angeheftetes Symbol und
/// Benachrichtigungen für Windows zusammen.
pub fn set_app_id(id: &str) {
    let _ = unsafe { SetCurrentProcessExplicitAppUserModelID(&HSTRING::from(id)) };
}

/// Ohne Konsole bliebe ein Absturz sonst unsichtbar.
pub fn report_crashes() {
    std::panic::set_hook(Box::new(|info| {
        let text = format!(
            "FocusDesk musste beendet werden. Deine Daten sind gespeichert.\n\n\
             Öffnet sich das Fenster gar nicht, fehlt oft die WebView2-Laufzeit von Microsoft. \
             FocusDesk-Setup.exe installiert sie mit.\n\n{info}"
        );
        unsafe {
            MessageBoxW(
                None,
                &HSTRING::from(text),
                w!("FocusDesk"),
                MB_OK | MB_ICONERROR,
            )
        };
    }));
}

/// Färbt die Titelleiste, `color` ist `#rrggbb`. Windows 10 kennt das nicht und behält seine Farbe.
pub fn paint_title_bar(window: HWND, color: &str) {
    let Some(rgb) = color
        .strip_prefix('#')
        .and_then(|hex| u32::from_str_radix(hex, 16).ok())
    else {
        return;
    };
    // COLORREF erwartet Blau, Grün, Rot.
    let color = COLORREF(rgb.swap_bytes() >> 8);
    let size = size_of::<COLORREF>() as u32;
    let _ = unsafe {
        DwmSetWindowAttribute(window, DWMWA_CAPTION_COLOR, (&raw const color).cast(), size)
    };
}

pub fn is_in_front(window: HWND) -> bool {
    window == unsafe { GetForegroundWindow() }
}

/// Zeigt eine Benachrichtigung ohne Ton, den spielt FocusDesk selbst.
pub fn toast(app_id: &str, text: &str, on_click: impl Fn() + Send + 'static) -> Result<()> {
    // Einen Klick meldet Windows nur, solange die Benachrichtigung hier noch existiert.
    static LATEST: Mutex<Option<ToastNotification>> = Mutex::new(None);

    let content = XmlDocument::new()?;
    content.LoadXml(h!(
        "<toast><visual><binding template='ToastGeneric'><text/></binding></visual><audio silent='true'/></toast>"
    ))?;
    content
        .SelectSingleNode(h!("//text"))?
        .SetInnerText(&HSTRING::from(text))?;

    let toast = ToastNotification::CreateToastNotification(&content)?;
    toast.Activated(&TypedEventHandler::new(move |_, _| {
        on_click();
        Ok(())
    }))?;
    ToastNotificationManager::CreateToastNotifierWithId(&HSTRING::from(app_id))?.Show(&toast)?;
    *LATEST.lock().unwrap() = Some(toast);
    Ok(())
}
