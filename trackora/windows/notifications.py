"""Native Windows 10/11 system toast notifications via WinRT ToastNotificationManager."""

from __future__ import annotations

import base64
import html
import subprocess
import sys
import threading
from pathlib import Path

_AUMID = "Trackora.Desktop"


def _ensure_aumid_registered(icon_path: Path | None = None) -> None:
    """Register Trackora's AppUserModelID under HKCU so Windows shows Trackora's name & icon."""
    if sys.platform != "win32":
        return
    import winreg

    key_path = rf"Software\Classes\AppUserModelId\{_AUMID}"
    with winreg.CreateKey(winreg.HKEY_CURRENT_USER, key_path) as key:
        winreg.SetValueEx(key, "DisplayName", 0, winreg.REG_SZ, "Trackora")
        if icon_path is not None and icon_path.exists():
            winreg.SetValueEx(key, "IconUri", 0, winreg.REG_SZ, str(icon_path.resolve()))


def build_toast_xml(title: str, body: str, icon_path: Path | None = None) -> str:
    """Build an XML-escaped Windows ToastNotification payload."""
    safe_title = html.escape(title or "Trackora")
    safe_body = html.escape(body or "")
    icon_xml = ""
    if icon_path is not None and icon_path.exists():
        safe_uri = html.escape(icon_path.resolve().as_uri())
        icon_xml = f'<image placement="appLogoOverride" hint-crop="circle" src="{safe_uri}"/>'

    return (
        "<toast>"
        "<visual>"
        '<binding template="ToastGeneric">'
        f"{icon_xml}"
        f"<text>{safe_title}</text>"
        f"<text>{safe_body}</text>"
        "</binding>"
        "</visual>"
        "</toast>"
    )


def _dispatch_winrt_toast(title: str, body: str, icon_path: Path | None = None) -> bool:
    """Synchronously invoke Windows ToastNotificationManager using hidden PowerShell."""
    if sys.platform != "win32":
        return False

    try:
        _ensure_aumid_registered(icon_path)
    except Exception:
        pass

    toast_xml = build_toast_xml(title, body, icon_path)
    ps_xml_literal = toast_xml.replace("'", "''")
    ps_script = (
        "[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null\n"
        "[Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null\n"
        "$xml = New-Object Windows.Data.Xml.Dom.XmlDocument\n"
        f"$xml.LoadXml('{ps_xml_literal}')\n"
        f"$notifier = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{_AUMID}')\n"
        "$notifier.Show([Windows.UI.Notifications.ToastNotification]::new($xml))\n"
    )
    encoded = base64.b64encode(ps_script.encode("utf-16le")).decode("ascii")
    creationflags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    res = subprocess.run(
        ["powershell", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-EncodedCommand", encoded],
        capture_output=True,
        text=True,
        timeout=10,
        creationflags=creationflags,
        check=False,
    )
    return res.returncode == 0


def send_windows_notification(
    title: str,
    body: str,
    icon_path: Path | None = None,
    *,
    async_dispatch: bool = True,
) -> bool:
    """Send a native Windows system toast notification without blocking the UI thread."""
    if sys.platform != "win32":
        return False

    if not async_dispatch:
        try:
            return _dispatch_winrt_toast(title, body, icon_path)
        except Exception:
            return False

    def _worker() -> None:
        try:
            _dispatch_winrt_toast(title, body, icon_path)
        except Exception:
            pass

    thread = threading.Thread(target=_worker, name="trackora-win-toast", daemon=True)
    thread.start()
    return True
