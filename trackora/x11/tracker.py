"""Native X11 active window and idle state provider for Linux Mint / X11 desktops."""

from __future__ import annotations

import ctypes
import os
import re
import subprocess
import sys
from typing import Any

from trackora.models.window_state import WindowState
from trackora.utils.time import now_utc, to_storage_timestamp
from trackora.window_state import WindowStateProvider, WindowStateReadResult

_SCREEN_LOCKERS = frozenset({
    "cinnamon-screensaver",
    "mate-screensaver",
    "xfce4-screensaver",
    "xscreensaver",
    "light-locker",
    "gnome-screensaver",
    "i3lock",
    "slock",
    "physlock",
})

_DESKTOP_SHELL_APPS = frozenset({
    "nemo-desktop",
    "desktop_window",
    "xfdesktop",
    "caja-desktop",
    "pcmanfm",
})

_TRANSIENT_SHELL_APPS = frozenset({
    "cinnamon",
    "xfce4-panel",
    "mate-panel",
    "tint2",
    "polybar",
    "plank",
    "rofi",
    "dmenu",
})

_X11_ERROR_CALLBACK_REF: Any = None


class _XScreenSaverInfo(ctypes.Structure):
    _fields_ = [
        ("window", ctypes.c_ulong),
        ("state", ctypes.c_int),
        ("kind", ctypes.c_int),
        ("til_or_since", ctypes.c_ulong),
        ("idle", ctypes.c_ulong),
        ("eventMask", ctypes.c_ulong),
    ]


class _XErrorEvent(ctypes.Structure):
    _fields_ = [
        ("type", ctypes.c_int),
        ("display", ctypes.c_void_p),
        ("resourceid", ctypes.c_ulong),
        ("serial", ctypes.c_ulong),
        ("error_code", ctypes.c_ubyte),
        ("request_code", ctypes.c_ubyte),
        ("minor_code", ctypes.c_ubyte),
    ]


def _load_x11_libraries() -> tuple[Any, Any] | tuple[None, None]:
    """Load libX11 (and optional libXss for AFK detection) on POSIX systems."""
    if sys.platform in ("win32", "darwin"):
        return None, None

    x11 = None
    for name in ("libX11.so.6", "libX11.so"):
        try:
            x11 = ctypes.CDLL(name)
            break
        except OSError:
            continue
    if x11 is None:
        return None, None

    # Configure signatures carefully for 64-bit pointers and XIDs (unsigned long).
    x11.XOpenDisplay.argtypes = [ctypes.c_char_p]
    x11.XOpenDisplay.restype = ctypes.c_void_p

    x11.XCloseDisplay.argtypes = [ctypes.c_void_p]
    x11.XCloseDisplay.restype = ctypes.c_int

    x11.XDefaultRootWindow.argtypes = [ctypes.c_void_p]
    x11.XDefaultRootWindow.restype = ctypes.c_ulong

    x11.XInternAtom.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_int]
    x11.XInternAtom.restype = ctypes.c_ulong

    x11.XGetWindowProperty.argtypes = [
        ctypes.c_void_p,  # display
        ctypes.c_ulong,   # window
        ctypes.c_ulong,   # property
        ctypes.c_long,    # long_offset
        ctypes.c_long,    # long_length
        ctypes.c_int,     # delete
        ctypes.c_ulong,   # req_type (AnyPropertyType = 0)
        ctypes.POINTER(ctypes.c_ulong),  # actual_type_return
        ctypes.POINTER(ctypes.c_int),    # actual_format_return
        ctypes.POINTER(ctypes.c_ulong),  # nitems_return
        ctypes.POINTER(ctypes.c_ulong),  # bytes_after_return
        ctypes.POINTER(ctypes.c_void_p), # prop_return
    ]
    x11.XGetWindowProperty.restype = ctypes.c_int

    x11.XFree.argtypes = [ctypes.c_void_p]
    x11.XFree.restype = ctypes.c_int

    # Prevent transient BadWindow X errors (when windows close mid-poll) from killing Python.
    global _X11_ERROR_CALLBACK_REF
    err_handler_type = ctypes.CFUNCTYPE(ctypes.c_int, ctypes.c_void_p, ctypes.POINTER(_XErrorEvent))
    x11.XSetErrorHandler.argtypes = [err_handler_type]
    x11.XSetErrorHandler.restype = ctypes.c_void_p
    if _X11_ERROR_CALLBACK_REF is None:
        _X11_ERROR_CALLBACK_REF = err_handler_type(lambda _disp, _err: 0)
    x11.XSetErrorHandler(_X11_ERROR_CALLBACK_REF)

    xss = None
    for name in ("libXss.so.1", "libXss.so"):
        try:
            xss = ctypes.CDLL(name)
            xss.XScreenSaverAllocInfo.argtypes = []
            xss.XScreenSaverAllocInfo.restype = ctypes.POINTER(_XScreenSaverInfo)
            xss.XScreenSaverQueryInfo.argtypes = [
                ctypes.c_void_p,
                ctypes.c_ulong,
                ctypes.POINTER(_XScreenSaverInfo),
            ]
            xss.XScreenSaverQueryInfo.restype = ctypes.c_int
            break
        except (OSError, AttributeError):
            xss = None

    return x11, xss


def _decode_wm_class_bytes(raw: bytes) -> tuple[str, str]:
    """Parse X11 WM_CLASS null-delimited 'instance\\0Class\\0' into (instance, class)."""
    parts = [p.decode("utf-8", errors="replace").strip() for p in raw.split(b"\x00") if p.strip()]
    if not parts:
        return "", ""
    instance = parts[0]
    wm_class = parts[1] if len(parts) > 1 else parts[0]
    return instance, wm_class


def _parse_xprop_active_window(output: str) -> int | None:
    match = re.search(r"0x[0-9a-fA-F]+", output or "")
    if not match:
        return None
    try:
        wid = int(match.group(0), 16)
        return wid if wid > 0 else None
    except ValueError:
        return None


def _parse_xprop_wm_class(output: str) -> tuple[str, str]:
    matches = re.findall(r'"([^"]*)"', output or "")
    if not matches:
        return "", ""
    instance = matches[0].strip()
    wm_class = matches[1].strip() if len(matches) > 1 else instance
    return instance, wm_class


def _parse_xprop_string_value(output: str) -> str:
    if "=" not in (output or ""):
        return ""
    rhs = output.split("=", 1)[1].strip()
    if rhs.startswith('"') and rhs.endswith('"') and len(rhs) >= 2:
        return rhs[1:-1]
    return rhs


class X11WindowStateProvider(WindowStateProvider):
    """Native active window provider for Linux X11 sessions (Cinnamon, MATE, XFCE)."""

    def __init__(self, idle_threshold_sec: float = 300.0) -> None:
        super().__init__()
        self.idle_threshold_sec = float(idle_threshold_sec)
        self._x11, self._xss = _load_x11_libraries()
        self._display: Any = None
        self._atoms: dict[str, int] = {}

    def close(self) -> None:
        """Close any cached X11 Display connection cleanly."""
        if self._display and self._x11 is not None:
            try:
                self._x11.XCloseDisplay(self._display)
            except Exception:
                pass
            self._display = None
            self._atoms.clear()

    def __del__(self) -> None:
        self.close()

    def __enter__(self) -> X11WindowStateProvider:
        return self

    def __exit__(self, *_args: object) -> None:
        self.close()

    def _ensure_display(self) -> Any:
        if self._x11 is None:
            return None
        if not self._display:
            disp_name = os.environ.get("DISPLAY")
            if not disp_name:
                return None
            self._display = self._x11.XOpenDisplay(disp_name.encode("utf-8"))
        return self._display

    def _intern_atom(self, disp: Any, name: str) -> int:
        if name not in self._atoms:
            self._atoms[name] = int(self._x11.XInternAtom(disp, name.encode("ascii"), 0))
        return self._atoms[name]

    def _get_property(
        self,
        disp: Any,
        window: int,
        atom_name: str,
        long_length: int = 1024,
    ) -> tuple[int, int, int, bytes] | None:
        atom = self._intern_atom(disp, atom_name)
        if not atom:
            return None
        actual_type = ctypes.c_ulong(0)
        actual_format = ctypes.c_int(0)
        nitems = ctypes.c_ulong(0)
        bytes_after = ctypes.c_ulong(0)
        prop_ptr = ctypes.c_void_p(0)

        status = self._x11.XGetWindowProperty(
            disp,
            ctypes.c_ulong(window),
            ctypes.c_ulong(atom),
            0,
            long_length,
            0,
            0,  # AnyPropertyType
            ctypes.byref(actual_type),
            ctypes.byref(actual_format),
            ctypes.byref(nitems),
            ctypes.byref(bytes_after),
            ctypes.byref(prop_ptr),
        )
        if status != 0 or not prop_ptr.value:
            return None
        try:
            count = int(nitems.value)
            fmt = int(actual_format.value)
            if actual_type.value == 0 or fmt == 0:
                return None
            if fmt == 8:
                raw = ctypes.string_at(prop_ptr.value, count)
            elif fmt == 16:
                raw = ctypes.string_at(prop_ptr.value, count * 2)
            elif fmt == 32:
                raw = ctypes.string_at(prop_ptr.value, count * ctypes.sizeof(ctypes.c_long))
            else:
                raw = b""
            return int(actual_type.value), fmt, count, raw
        finally:
            self._x11.XFree(prop_ptr)

    def _get_x11_idle_seconds(self, disp: Any | None) -> float:
        """Return seconds since last keyboard/mouse input using XScreenSaver or xprintidle."""
        if disp and self._xss is not None and self._x11 is not None:
            try:
                info_ptr = self._xss.XScreenSaverAllocInfo()
                if info_ptr:
                    try:
                        root = int(self._x11.XDefaultRootWindow(disp))
                        if self._xss.XScreenSaverQueryInfo(disp, ctypes.c_ulong(root), info_ptr):
                            return float(info_ptr.contents.idle) / 1000.0
                    finally:
                        self._x11.XFree(info_ptr)
            except Exception:
                pass

        try:
            res = subprocess.run(
                ["xprintidle"],
                capture_output=True,
                text=True,
                timeout=1.0,
                check=False,
            )
            if res.returncode == 0 and res.stdout.strip().isdigit():
                return float(int(res.stdout.strip())) / 1000.0
        except Exception:
            pass

        return 0.0

    def _get_window_via_xprop(self) -> tuple[int | None, str, str, str, bool, bool]:
        """Fallback using x11-utils `xprop` CLI when libX11 ctypes is unavailable."""
        res_root = subprocess.run(
            ["xprop", "-root", "_NET_ACTIVE_WINDOW"],
            capture_output=True,
            text=True,
            timeout=1.0,
            check=False,
        )
        if res_root.returncode != 0:
            raise RuntimeError(res_root.stderr.strip() or "xprop -root failed")

        wid = _parse_xprop_active_window(res_root.stdout)
        if not wid:
            return None, "", "", "", False, False

        res_win = subprocess.run(
            ["xprop", "-id", hex(wid), "WM_CLASS", "_NET_WM_NAME", "WM_NAME", "_NET_WM_WINDOW_TYPE"],
            capture_output=True,
            text=True,
            timeout=1.0,
            check=False,
        )
        if res_win.returncode != 0:
            return wid, "", "", "", False, False

        instance, wm_class = "", ""
        net_title, wm_title = "", ""
        win_type = ""
        for line in res_win.stdout.splitlines():
            if line.startswith("WM_CLASS("):
                instance, wm_class = _parse_xprop_wm_class(line)
            elif line.startswith("_NET_WM_NAME("):
                net_title = _parse_xprop_string_value(line)
            elif line.startswith("WM_NAME("):
                wm_title = _parse_xprop_string_value(line)
            elif line.startswith("_NET_WM_WINDOW_TYPE("):
                win_type = line

        is_desktop = "_NET_WM_WINDOW_TYPE_DESKTOP" in win_type
        is_dock = "_NET_WM_WINDOW_TYPE_DOCK" in win_type
        return wid, instance, wm_class, (net_title or wm_title), is_desktop, is_dock

    def get_window_state(self) -> WindowStateReadResult:
        if sys.platform in ("win32", "darwin"):
            return WindowStateReadResult(state=None, error="X11 tracker can only run on Linux/BSD X11")

        if not (os.environ.get("DISPLAY") or "").strip():
            return WindowStateReadResult(state=None, error="X11 DISPLAY is not set")

        try:
            disp = self._ensure_display()
            idle_sec = self._get_x11_idle_seconds(disp)
            if idle_sec >= self.idle_threshold_sec:
                return WindowStateReadResult(state=None, error=f"User idle / AFK for {idle_sec:.1f}s")

            instance = ""
            wm_class = ""
            title = ""
            is_desktop = False
            is_dock = False

            if disp:
                root = int(self._x11.XDefaultRootWindow(disp))
                active_prop = self._get_property(disp, root, "_NET_ACTIVE_WINDOW", long_length=1)
                if not active_prop or len(active_prop[3]) < ctypes.sizeof(ctypes.c_ulong):
                    return WindowStateReadResult(state=None, error="No active window focused")

                wid = ctypes.c_ulong.from_buffer_copy(active_prop[3][:ctypes.sizeof(ctypes.c_ulong)]).value
                if not wid:
                    return WindowStateReadResult(state=None, error="No active window focused")

                type_prop = self._get_property(disp, wid, "_NET_WM_WINDOW_TYPE", long_length=16)
                if type_prop and type_prop[2] > 0:
                    desktop_atom = self._intern_atom(disp, "_NET_WM_WINDOW_TYPE_DESKTOP")
                    dock_atom = self._intern_atom(disp, "_NET_WM_WINDOW_TYPE_DOCK")
                    step = ctypes.sizeof(ctypes.c_long)
                    for i in range(type_prop[2]):
                        chunk = type_prop[3][i * step : (i + 1) * step]
                        if len(chunk) == step:
                            atom_val = ctypes.c_ulong.from_buffer_copy(chunk).value
                            if atom_val == desktop_atom:
                                is_desktop = True
                            elif atom_val == dock_atom:
                                is_dock = True

                cls_prop = self._get_property(disp, wid, "WM_CLASS", long_length=256)
                if cls_prop:
                    instance, wm_class = _decode_wm_class_bytes(cls_prop[3])

                title_prop = self._get_property(disp, wid, "_NET_WM_NAME", long_length=1024)
                if title_prop and title_prop[3]:
                    title = title_prop[3].decode("utf-8", errors="replace").strip()
                else:
                    legacy_prop = self._get_property(disp, wid, "WM_NAME", long_length=1024)
                    if legacy_prop and legacy_prop[3]:
                        title = legacy_prop[3].decode("utf-8", errors="replace").strip()
            else:
                wid, instance, wm_class, title, is_desktop, is_dock = self._get_window_via_xprop()
                if not wid:
                    return WindowStateReadResult(state=None, error="No active window focused")

            raw_id = (instance or wm_class or "").strip()
            raw_lower = raw_id.lower()

            if raw_lower in _SCREEN_LOCKERS or wm_class.lower() in _SCREEN_LOCKERS:
                return WindowStateReadResult(state=None, error="System locked / screensaver active")

            if is_dock or raw_lower in _TRANSIENT_SHELL_APPS:
                return WindowStateReadResult(state=None, error=f"Transient shell panel focus: {raw_id or 'dock'}")

            if is_desktop or raw_lower in _DESKTOP_SHELL_APPS:
                return WindowStateReadResult(
                    state=WindowState(
                        app="Desktop",
                        title="Desktop",
                        timestamp=to_storage_timestamp(now_utc()),
                    ),
                    error=None,
                )

            app = raw_id or "Unknown"
            return WindowStateReadResult(
                state=WindowState(
                    app=app,
                    title=title,
                    timestamp=to_storage_timestamp(now_utc()),
                ),
                error=None,
            )
        except Exception as exc:
            self.close()
            return WindowStateReadResult(state=None, error=f"X11 API error: {exc}")
