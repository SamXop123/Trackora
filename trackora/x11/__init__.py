"""Native X11 window tracking and session detection for X11 desktops (e.g. Linux Mint)."""

from __future__ import annotations

from trackora.x11.session import is_x11_desktop_env, is_x11_service_active, is_x11_session
from trackora.x11.tracker import X11WindowStateProvider

__all__ = [
    "X11WindowStateProvider",
    "is_x11_desktop_env",
    "is_x11_service_active",
    "is_x11_session",
]
