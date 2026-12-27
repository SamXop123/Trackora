"""Session and daemon detection helpers for Linux X11 environments (Mint, MATE, XFCE)."""

from __future__ import annotations

import os
import subprocess
import sys
from collections.abc import Mapping

from trackora.utils.lock import TrackoraInstanceLock
from trackora.utils.paths import default_lock_path


def is_x11_session(
    env: Mapping[str, str] | None = None,
    platform: str | None = None,
) -> bool:
    """Return True when running inside a Linux X11 graphical session."""
    plat = sys.platform if platform is None else platform
    if plat == "win32" or plat == "darwin":
        return False

    environ = os.environ if env is None else env
    display = (environ.get("DISPLAY") or "").strip()
    if not display:
        return False

    session_type = (environ.get("XDG_SESSION_TYPE") or "").strip().lower()
    if session_type == "x11":
        return True
    if session_type == "wayland":
        return False

    wayland_display = (environ.get("WAYLAND_DISPLAY") or "").strip()
    return not bool(wayland_display)


def is_x11_desktop_env(env: Mapping[str, str] | None = None) -> str:
    """Return the lowercased desktop name (e.g. 'x-cinnamon', 'xfce', 'mate') or ''."""
    environ = os.environ if env is None else env
    return (environ.get("XDG_CURRENT_DESKTOP") or "").strip().lower()


def is_x11_service_active() -> bool:
    """Check whether the Trackora daemon is active via systemd user unit or lock file."""
    try:
        res = subprocess.run(
            ["systemctl", "--user", "is-active", "--quiet", "trackora.service"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
        if res.returncode == 0:
            return True
    except Exception:
        pass

    try:
        lock = TrackoraInstanceLock(default_lock_path())
        if lock.acquire():
            lock.release()
            return False
        return True
    except Exception:
        return False
