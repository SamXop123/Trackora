"""Shared GUI utility functions."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
import os
import sys
import threading
from typing import Callable

from PySide6.QtCore import (
    QCoreApplication,
    QFileInfo,
    QObject,
    QRunnable,
    QSize,
    Qt,
    QThread,
    QThreadPool,
    Signal,
    Slot,
)
from PySide6.QtGui import QGuiApplication, QIcon, QImage, QPixmap
from PySide6.QtWidgets import QFileIconProvider

# Linux/GNOME icon theme candidate list
_ICON_THEME_MAP: dict[str, list[str]] = {
    "VS Code": ["vscode", "visual-studio-code", "com.visualstudio.code", "com.visualstudio.code.oss", "code-oss", "code"],
    "Obsidian": ["md.obsidian.Obsidian", "obsidian", "md.obsidian"],
    "Md.Obsidian": ["md.obsidian.Obsidian", "obsidian", "md.obsidian"],
    "Document Viewer": ["org.gnome.Papers", "document-viewer", "org.gnome.Papers.desktop", "evince"],
    "Org.Gnome.Papers": ["org.gnome.Papers", "document-viewer"],
    "Papers": ["org.gnome.Papers", "document-viewer"],
    "Chrome": ["google-chrome", "chromium"],
    "Chromium": ["chromium"],
    "Brave": ["brave-browser"],
    "Firefox": ["firefox"],
    "Spotify": ["spotify"],
    "Discord": ["discord"],
    "Slack": ["slack"],
    "Telegram": ["telegram-desktop", "telegram"],
    "Files": ["org.gnome.Nautilus", "system-file-manager"],
    "Console": ["org.gnome.Console", "utilities-terminal"],
    "Settings": ["org.gnome.Settings", "preferences-system"],
    "Kitty": ["kitty"],
    "Terminal": ["org.gnome.Console", "utilities-terminal", "gnome-terminal"],
    "GitHub Desktop": ["github-desktop"],
    "Cursor": ["co.anysphere.cursor", "cursor"],
}
_FALLBACK_ICON = "application-x-executable"
_RASTER_IMAGE_EXTS = (".png", ".jpg", ".jpeg", ".bmp", ".webp")
_FILE_ICON_EXTS = _RASTER_IMAGE_EXTS + (".ico",)

# Main-thread-only caches and pending callback queues for resolved QPixmaps
_ICON_CACHE: dict[str, QPixmap] = {}
_MISSING_ICON_CACHE: set[str] = set()
_PENDING_ICON_CALLBACKS: dict[str, list[Callable[[QPixmap | None], None]]] = defaultdict(list)
_RESOLVING_ICONS: set[str] = set()


@dataclass(frozen=True)
class _PreparedIconSpec:
    """Thread-safe icon resolution payload built off the Qt GUI thread."""

    image: QImage | None = None
    image_paths: tuple[str, ...] = ()
    exe_path: str | None = None
    win_desktop_icon: bool = False
    theme_candidates: tuple[str, ...] = ()


def _assert_main_thread(operation: str) -> None:
    """Ensure Qt GUI objects are only accessed on the main GUI thread."""
    app = QCoreApplication.instance()
    if app is not None and QThread.currentThread() != app.thread():
        raise RuntimeError(f"{operation} must be called on the main Qt GUI thread")


def _get_device_pixel_ratio() -> float:
    """Return the active GUI application's device pixel ratio on the main thread."""
    app = QCoreApplication.instance()
    if isinstance(app, QGuiApplication):
        try:
            return max(1.0, float(app.devicePixelRatio()))
        except Exception:
            pass
    return 1.0


class _IconWorkerSignals(QObject):
    """Main-thread signal relay that delivers worker results via queued execution."""

    icon_loaded = Signal(str, int, object)  # app_name, size, _PreparedIconSpec | None

    def __init__(self, parent: QObject | None = None) -> None:
        super().__init__(parent)
        self.icon_loaded.connect(
            self._handle_icon_loaded,
            Qt.ConnectionType.QueuedConnection,
        )

    @Slot(str, int, object)
    def _handle_icon_loaded(self, app_name: str, size: int, payload: object) -> None:
        _on_icon_loaded_slot(app_name, size, payload)


_SIGNALS: _IconWorkerSignals | None = None


def _get_signals() -> _IconWorkerSignals:
    """Return the main-thread signal relay, initializing it only on the main thread."""
    global _SIGNALS
    _assert_main_thread("_get_signals")
    app = QCoreApplication.instance()

    if _SIGNALS is not None:
        try:
            sig_thread = _SIGNALS.thread()
            sig_parent = _SIGNALS.parent()
        except RuntimeError:
            _SIGNALS = None
        else:
            if app is not None and (sig_thread != app.thread() or sig_parent is not app):
                _SIGNALS = None

    if _SIGNALS is None:
        _SIGNALS = _IconWorkerSignals(parent=app)
    return _SIGNALS


def _load_qimage_for_icon(path: str, size: int, dpr: float) -> QImage | None:
    """Load and downscale a raster image into a thread-safe QImage."""
    if not path or not path.lower().endswith(_RASTER_IMAGE_EXTS):
        return None
    if not os.path.exists(path):
        return None

    image = QImage(path)
    if image.isNull():
        return None

    logical_size = max(1, int(size))
    effective_dpr = max(1.0, float(dpr))
    max_dim = max(image.width(), image.height())
    if max_dim > logical_size:
        target_px = max(logical_size, round(logical_size * effective_dpr))
        if max_dim > target_px:
            image = image.scaled(
                target_px,
                target_px,
                Qt.AspectRatioMode.KeepAspectRatio,
                Qt.TransformationMode.SmoothTransformation,
            )
            max_dim = max(image.width(), image.height())
        actual_dpr = max(1.0, min(effective_dpr, max_dim / logical_size))
        image.setDevicePixelRatio(actual_dpr)
    return image


def _load_first_qimage(paths: list[str], size: int, dpr: float) -> QImage | None:
    """Return the first decodable raster QImage from candidate file paths."""
    for path in paths:
        image = _load_qimage_for_icon(path, size, dpr)
        if image is not None:
            return image
    return None


def _prepare_win32_icon_spec(app_name: str, size: int, dpr: float) -> _PreparedIconSpec:
    """Resolve Windows executable and UWP icon paths without GUI allocations."""
    exe_path = _find_win32_exe_path(app_name)
    if not exe_path:
        return _PreparedIconSpec()

    image_paths: list[str] = []
    uwp_icon = None
    if not exe_path.lower().endswith(_FILE_ICON_EXTS):
        uwp_icon = _find_uwp_png_icon(exe_path)

    if uwp_icon and os.path.exists(uwp_icon):
        image_paths.append(uwp_icon)
    if exe_path.lower().endswith(_FILE_ICON_EXTS) and os.path.exists(exe_path):
        if exe_path not in image_paths:
            image_paths.append(exe_path)

    return _PreparedIconSpec(
        image=_load_first_qimage(image_paths, size, dpr),
        image_paths=tuple(image_paths),
        exe_path=exe_path if os.path.exists(exe_path) else None,
    )


def _prepare_linux_icon_spec(
    app_name: str, lower_name: str, size: int, dpr: float
) -> _PreparedIconSpec:
    """Collect Linux theme candidates and desktop image paths off the GUI thread."""
    raw_candidates = list(_ICON_THEME_MAP.get(app_name, []))
    try:
        from trackora.utils.app_names import _get_linux_desktop_index

        dt_index = _get_linux_desktop_index()
        if lower_name in dt_index:
            dt_icon = dt_index[lower_name][1]
            if dt_icon and dt_icon not in raw_candidates:
                raw_candidates.insert(0, dt_icon)
        else:
            for k, (_, dt_icon) in dt_index.items():
                if (
                    k.startswith(lower_name + ".")
                    or k.endswith("." + lower_name)
                    or lower_name in k.split(".")
                ) and dt_icon:
                    if dt_icon not in raw_candidates:
                        raw_candidates.insert(0, dt_icon)
                    break
    except Exception:
        pass

    for name_variant in (app_name, app_name.lower(), app_name.lower().replace(" ", "-")):
        if name_variant not in raw_candidates:
            raw_candidates.append(name_variant)

    image_paths: list[str] = []
    theme_candidates: list[str] = []
    seen_themes: set[str] = set()
    for name in raw_candidates:
        if os.path.isabs(name) and os.path.isfile(name):
            if name not in image_paths:
                image_paths.append(name)
            continue
        for test_name in (name, name.lower(), name.replace(" ", "-")):
            if test_name and test_name not in seen_themes:
                seen_themes.add(test_name)
                theme_candidates.append(test_name)

    return _PreparedIconSpec(
        image=_load_first_qimage(image_paths, size, dpr),
        image_paths=tuple(image_paths),
        theme_candidates=tuple(theme_candidates),
    )


def _prepare_icon_spec(app_name: str, size: int, dpr: float = 1.0) -> _PreparedIconSpec:
    """Perform worker-safe path discovery and raster QImage loading."""
    if not app_name or not app_name.strip():
        return _PreparedIconSpec()

    lower_name = app_name.lower().strip()

    # Trackora asset logo fallback (works across all platforms)
    if lower_name in ("trackora", "trackora dashboard", "trackora-dashboard"):
        try:
            from trackora.utils.paths import get_asset_path

            logo_path = get_asset_path("trackora_logo.png")
            if logo_path.exists():
                logo_str = str(logo_path)
                return _PreparedIconSpec(
                    image=_load_qimage_for_icon(logo_str, size, dpr),
                    image_paths=(logo_str,),
                )
        except Exception:
            pass
        return _PreparedIconSpec()

    if lower_name == "desktop":
        if sys.platform == "win32":
            return _PreparedIconSpec(win_desktop_icon=True)
        return _PreparedIconSpec(
            theme_candidates=(
                "user-desktop",
                "desktop",
                "preferences-desktop-wallpaper",
                "preferences-desktop",
            )
        )

    if sys.platform == "win32":
        return _prepare_win32_icon_spec(app_name, size, dpr)

    return _prepare_linux_icon_spec(app_name, lower_name, size, dpr)


def _icon_to_valid_pixmap(icon: QIcon, size: int) -> QPixmap | None:
    """Extract a non-null QPixmap from a QIcon on the main GUI thread."""
    if icon.isNull():
        return None
    pixmap = icon.pixmap(QSize(size, size))
    return pixmap if not pixmap.isNull() else None


def _materialize_icon_pixmap(spec: _PreparedIconSpec | None, size: int) -> QPixmap | None:
    """Convert a prepared icon spec into a QPixmap on the main GUI thread."""
    _assert_main_thread("_materialize_icon_pixmap")
    if spec is None:
        return None

    if spec.image is not None and not spec.image.isNull():
        pixmap = QPixmap.fromImage(spec.image)
        if not pixmap.isNull():
            return pixmap

    for path in spec.image_paths:
        try:
            pixmap = _icon_to_valid_pixmap(QIcon(path), size)
            if pixmap is not None:
                return pixmap
        except Exception:
            continue

    provider_target: QFileIconProvider.IconType | QFileInfo | None = None
    if spec.win_desktop_icon:
        provider_target = QFileIconProvider.IconType.Desktop
    elif spec.exe_path:
        provider_target = QFileInfo(spec.exe_path)

    if provider_target is not None:
        try:
            pixmap = _icon_to_valid_pixmap(QFileIconProvider().icon(provider_target), size)
            if pixmap is not None:
                return pixmap
        except Exception:
            pass

    for theme_name in spec.theme_candidates:
        try:
            pixmap = _icon_to_valid_pixmap(QIcon.fromTheme(theme_name), size)
            if pixmap is not None:
                return pixmap
        except Exception:
            continue

    return None


def _cache_icon_pixmap(cache_key: str, pixmap: QPixmap | None) -> QPixmap | None:
    """Store resolved QPixmap or missing-icon sentinel in the main-thread caches."""
    if pixmap is not None and not pixmap.isNull():
        _ICON_CACHE[cache_key] = pixmap
        return pixmap
    _MISSING_ICON_CACHE.add(cache_key)
    return None


def _on_icon_loaded_slot(
    app_name: str,
    size: int,
    payload: _PreparedIconSpec | QImage | QPixmap | None,
) -> None:
    """Finalize icon pixmap creation and notify waiting UI callbacks on the main thread."""
    _assert_main_thread("_on_icon_loaded_slot")
    cache_key = f"{app_name}_{size}"
    _RESOLVING_ICONS.discard(cache_key)

    if cache_key in _ICON_CACHE:
        pixmap: QPixmap | None = _ICON_CACHE[cache_key]
    elif cache_key in _MISSING_ICON_CACHE:
        pixmap = None
    else:
        if isinstance(payload, _PreparedIconSpec):
            raw_pixmap = _materialize_icon_pixmap(payload, size)
        elif isinstance(payload, QImage):
            raw_pixmap = QPixmap.fromImage(payload) if not payload.isNull() else None
        elif isinstance(payload, QPixmap):
            raw_pixmap = payload if not payload.isNull() else None
        else:
            raw_pixmap = None

        pixmap = _cache_icon_pixmap(cache_key, raw_pixmap)

    callbacks = _PENDING_ICON_CALLBACKS.pop(cache_key, [])
    for cb in callbacks:
        try:
            cb(pixmap)
        except Exception:
            pass


class _AsyncIconTask(QRunnable):
    """Worker runnable that resolves icon paths and QImages without touching Qt GUI classes."""

    def __init__(
        self,
        app_name: str,
        size: int,
        dpr: float,
        signals: _IconWorkerSignals,
    ) -> None:
        super().__init__()
        self.setAutoDelete(True)
        self.app_name = app_name
        self.size = size
        self.dpr = dpr
        self._signals = signals

    def run(self) -> None:
        spec: _PreparedIconSpec | None = None
        try:
            spec = _prepare_icon_spec(self.app_name, self.size, self.dpr)
        except Exception:
            spec = None
        finally:
            try:
                self._signals.icon_loaded.emit(self.app_name, self.size, spec)
            except RuntimeError:
                pass
            except Exception:
                pass


def _resolve_app_icon_sync(app_name: str, size: int) -> QPixmap | None:
    """Internal synchronous icon resolver (main GUI thread only)."""
    _assert_main_thread("_resolve_app_icon_sync")
    cache_key = f"{app_name}_{size}"
    if cache_key in _ICON_CACHE:
        return _ICON_CACHE[cache_key]
    if cache_key in _MISSING_ICON_CACHE:
        return None

    spec = _prepare_icon_spec(app_name, size, _get_device_pixel_ratio())
    return _cache_icon_pixmap(cache_key, _materialize_icon_pixmap(spec, size))


def get_app_icon(
    app_name: str,
    size: int = 24,
    on_loaded: Callable[[QPixmap | None], None] | None = None,
) -> QPixmap | None:
    """Retrieve application icon.

    If on_loaded is provided and the icon is not yet cached, heavy lookup and
    QImage loading run asynchronously in a worker thread while QIcon/QPixmap/
    QFileIconProvider operations run strictly on the main GUI thread.
    """
    _assert_main_thread("get_app_icon")
    cache_key = f"{app_name}_{size}"
    if cache_key in _ICON_CACHE:
        return _ICON_CACHE[cache_key]
    if cache_key in _MISSING_ICON_CACHE:
        return None

    if on_loaded is not None:
        signals = _get_signals()
        _PENDING_ICON_CALLBACKS[cache_key].append(on_loaded)
        if cache_key not in _RESOLVING_ICONS:
            _RESOLVING_ICONS.add(cache_key)
            task = _AsyncIconTask(app_name, size, _get_device_pixel_ratio(), signals)
            QThreadPool.globalInstance().start(task)
        return None

    # Fallback to synchronous resolution if no callback was passed
    return _resolve_app_icon_sync(app_name, size)


_WIN_APP_ALIASES: dict[str, list[str]] = {
    "vs code": ["code", "code.exe", "vscode", "visual studio code"],
    "vscode": ["code", "code.exe", "vs code"],
    "visual studio code": ["code", "code.exe", "vscode"],
    "code": ["code", "code.exe", "vscode", "vs code"],
    "chrome": ["chrome", "chrome.exe", "google chrome"],
    "firefox": ["firefox", "firefox.exe"],
    "brave": ["brave", "brave.exe", "brave-browser"],
    "spotify": ["spotify", "spotify.exe"],
    "discord": ["discord", "discord.exe"],
    "slack": ["slack", "slack.exe"],
    "telegram": ["telegram", "telegram.exe"],
    "whatsapp": ["whatsapp", "whatsapp.exe", "whatsapp.root", "whatsappdesktop"],
    "whatsapp.root": ["whatsapp.root", "whatsapp", "whatsapp.exe"],
    "whatsappdesktop": ["whatsappdesktop", "whatsapp", "whatsapp.exe"],
    "onenote": ["onenote", "onenoteim", "onenote.exe", "onenoteim.exe"],
    "settings": ["systemsettings", "systemsettings.exe", "settings"],
}

_START_MENU_SHORTCUT_INDEX: dict[str, str] | None = None
_EXE_SEARCH_CACHE: dict[str, str | None] = {}
_EXE_PATHS_JSON_CACHE: dict[str, str] = {}
_EXE_PATHS_JSON_MTIME: float = -1.0
_START_MENU_LOCK = threading.Lock()
_EXE_SEARCH_LOCK = threading.Lock()
_EXE_PATHS_LOCK = threading.Lock()


def _get_start_menu_shortcuts() -> dict[str, str]:
    global _START_MENU_SHORTCUT_INDEX
    with _START_MENU_LOCK:
        if _START_MENU_SHORTCUT_INDEX is not None:
            return _START_MENU_SHORTCUT_INDEX

        shortcuts: dict[str, str] = {}
        start_menu_dirs = [
            os.path.join(os.environ.get("APPDATA", ""), "Microsoft", "Windows", "Start Menu", "Programs"),
            os.path.join(os.environ.get("ALLUSERSPROFILE", ""), "Microsoft", "Windows", "Start Menu", "Programs"),
        ]
        for sm_dir in start_menu_dirs:
            if not os.path.exists(sm_dir):
                continue
            try:
                for root_dir, _, files in os.walk(sm_dir):
                    for f in files:
                        if f.lower().endswith(".lnk"):
                            fname_lower = os.path.splitext(f.lower())[0]
                            if fname_lower not in shortcuts:
                                shortcuts[fname_lower] = os.path.join(root_dir, f)
            except Exception:
                pass
        _START_MENU_SHORTCUT_INDEX = shortcuts
        return _START_MENU_SHORTCUT_INDEX


def _cache_win32_exe_path(app_lower: str, path: str | None) -> str | None:
    with _EXE_SEARCH_LOCK:
        _EXE_SEARCH_CACHE[app_lower] = path
    return path


def _find_win32_exe_path(app_name: str) -> str | None:
    """Find Windows executable path for app_name via aliases, known paths, cache, registry, or Start Menu shortcuts."""
    if not app_name:
        return None

    app_lower = app_name.lower().strip()
    with _EXE_SEARCH_LOCK:
        if app_lower in _EXE_SEARCH_CACHE:
            return _EXE_SEARCH_CACHE[app_lower]

    # 0. Check direct known installation paths for common desktop apps
    known_paths = {
        "vs code": [
            os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "Microsoft VS Code", "Code.exe"),
            os.path.join(os.environ.get("ProgramFiles", ""), "Microsoft VS Code", "Code.exe"),
            os.path.join(os.environ.get("ProgramFiles(x86)", ""), "Microsoft VS Code", "Code.exe"),
        ],
        "vscode": [
            os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "Microsoft VS Code", "Code.exe"),
            os.path.join(os.environ.get("ProgramFiles", ""), "Microsoft VS Code", "Code.exe"),
        ],
        "visual studio code": [
            os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "Microsoft VS Code", "Code.exe"),
            os.path.join(os.environ.get("ProgramFiles", ""), "Microsoft VS Code", "Code.exe"),
        ],
        "chrome": [
            os.path.join(os.environ.get("ProgramFiles", ""), "Google", "Chrome", "Application", "chrome.exe"),
            os.path.join(os.environ.get("ProgramFiles(x86)", ""), "Google", "Chrome", "Application", "chrome.exe"),
        ],
        "edge": [
            os.path.join(os.environ.get("ProgramFiles(x86)", ""), "Microsoft", "Edge", "Application", "msedge.exe"),
            os.path.join(os.environ.get("ProgramFiles", ""), "Microsoft", "Edge", "Application", "msedge.exe"),
        ],
        "whatsapp": [
            os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WindowsApps", "WhatsApp.exe"),
            os.path.join(os.environ.get("LOCALAPPDATA", ""), "WhatsApp", "WhatsApp.exe"),
            os.path.join(os.environ.get("ProgramFiles", ""), "WindowsApps", "WhatsApp.exe"),
            os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "WhatsApp", "WhatsApp.exe"),
        ],
        "whatsapp.root": [
            os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WindowsApps", "WhatsApp.exe"),
            os.path.join(os.environ.get("LOCALAPPDATA", ""), "WhatsApp", "WhatsApp.exe"),
            os.path.join(os.environ.get("ProgramFiles", ""), "WindowsApps", "WhatsApp.exe"),
        ],
        "onenote": [
            os.path.join(os.environ.get("ProgramFiles", ""), "Microsoft Office", "root", "Office16", "ONENOTE.EXE"),
            os.path.join(os.environ.get("ProgramFiles(x86)", ""), "Microsoft Office", "root", "Office16", "ONENOTE.EXE"),
        ],
        "settings": [
            os.path.join(os.environ.get("windir", "C:\\Windows"), "ImmersiveControlPanel", "SystemSettings.exe"),
        ],
        "spotify": [
            os.path.join(os.environ.get("APPDATA", ""), "Spotify", "Spotify.exe"),
            os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WindowsApps", "Spotify.exe"),
        ],
    }

    if app_lower in known_paths:
        for p in known_paths[app_lower]:
            if p and os.path.exists(p):
                return _cache_win32_exe_path(app_lower, p)

    # Build search variants including aliases
    search_names = {app_lower, app_lower.replace(" ", "-"), app_lower.replace(" ", "_")}
    if app_lower in _WIN_APP_ALIASES:
        search_names.update(_WIN_APP_ALIASES[app_lower])

    # 1. Check daemon's JSON path cache (memory cached)
    try:
        from trackora.utils.paths import trackora_data_dir
        import json
        global _EXE_PATHS_JSON_MTIME, _EXE_PATHS_JSON_CACHE
        cache_file = trackora_data_dir() / "exe_paths.json"
        if cache_file.exists():
            with _EXE_PATHS_LOCK:
                mtime = cache_file.stat().st_mtime
                if mtime != _EXE_PATHS_JSON_MTIME:
                    _EXE_PATHS_JSON_CACHE = json.loads(cache_file.read_text(encoding="utf-8"))
                    _EXE_PATHS_JSON_MTIME = mtime
                exe_paths_snapshot = list(_EXE_PATHS_JSON_CACHE.items())
            for key, val in exe_paths_snapshot:
                if key.lower() in search_names:
                    if val and os.path.exists(val):
                        if "WindowsApps" in val or "Packages" in val:
                            uwp_icon = _find_uwp_png_icon(val)
                            if uwp_icon:
                                return _cache_win32_exe_path(app_lower, uwp_icon)
                        return _cache_win32_exe_path(app_lower, val)
    except Exception:
        pass

    # 2. Hardcoded system apps fallbacks
    sys_fallbacks = {
        "explorer": os.path.join(os.environ.get("windir", "C:\\Windows"), "explorer.exe"),
        "taskmgr": os.path.join(os.environ.get("windir", "C:\\Windows\\System32"), "taskmgr.exe"),
        "cmd": os.path.join(os.environ.get("windir", "C:\\Windows\\System32"), "cmd.exe"),
        "powershell": os.path.join(os.environ.get("windir", "C:\\Windows\\System32\\WindowsPowerShell\\v1.0"), "powershell.exe"),
    }
    if app_lower in sys_fallbacks:
        path = sys_fallbacks[app_lower]
        if os.path.exists(path):
            return _cache_win32_exe_path(app_lower, path)

    # 3. Registry App Paths
    try:
        import winreg
        for sname in search_names:
            for name in (sname, f"{sname}.exe"):
                for root in (winreg.HKEY_CURRENT_USER, winreg.HKEY_LOCAL_MACHINE):
                    key_path = f"Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\{name}"
                    try:
                        with winreg.OpenKey(root, key_path) as key:
                            val, _ = winreg.QueryValueEx(key, "")
                            if val and os.path.exists(val):
                                return _cache_win32_exe_path(app_lower, val)
                    except OSError:
                        continue
    except Exception:
        pass

    # 4. Start Menu shortcuts scan using single-pass index
    try:
        sm_shortcuts = _get_start_menu_shortcuts()
        for sname in search_names:
            if sname in sm_shortcuts:
                return _cache_win32_exe_path(app_lower, sm_shortcuts[sname])
        for key, path in sm_shortcuts.items():
            if any(sname in key for sname in search_names if len(sname) >= 3):
                return _cache_win32_exe_path(app_lower, path)
    except Exception:
        pass

    return _cache_win32_exe_path(app_lower, None)


def _find_uwp_png_icon(exe_path: str) -> str | None:
    """Scan the UWP package directory for a high-resolution logo PNG or ICO."""
    if not exe_path:
        return None
    try:
        app_dir = os.path.dirname(exe_path)
        search_dirs = [app_dir]
        parent_dir = os.path.dirname(app_dir)
        if "WindowsApps" in parent_dir or "Packages" in parent_dir:
            search_dirs.append(parent_dir)

        sub_names = ["assets", "images", "img", "icons", "res", "resources", "notepad"]
        for sd in list(search_dirs):
            for sub in sub_names:
                p = os.path.join(sd, sub)
                if os.path.exists(p) and p not in search_dirs:
                    search_dirs.append(p)

        candidates = []
        for s_dir in search_dirs:
            if not os.path.exists(s_dir):
                continue
            try:
                for file in os.listdir(s_dir):
                    f_lower = file.lower()
                    if f_lower.endswith((".png", ".ico")):
                        full_p = os.path.join(s_dir, file)
                        candidates.append((file, full_p))
            except Exception:
                pass

        if not candidates:
            return None

        priority_keywords = [
            "square44x44logo", "square150x150logo", "storelogo", "titleicon",
            "applist", "smalllogo", "graphicslogo", "logo", "icon"
        ]

        scored = []
        for name, path in candidates:
            n_lower = name.lower()
            if "bg" in n_lower or "background" in n_lower or "banner" in n_lower or "hero" in n_lower:
                continue
            score = 0
            for idx, kw in enumerate(priority_keywords):
                if kw in n_lower:
                    score += (len(priority_keywords) - idx) * 10
                    break
            if "scale-200" in n_lower or "targetsize" in n_lower:
                score += 5
            elif "scale-100" in n_lower:
                score += 2
            if score > 0:
                scored.append((score, path))

        if scored:
            scored.sort(key=lambda x: x[0], reverse=True)
            return scored[0][1]

        return candidates[0][1]
    except Exception:
        pass
    return None
