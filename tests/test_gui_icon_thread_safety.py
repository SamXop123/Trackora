from __future__ import annotations

import os
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest.mock import patch

try:
    os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
    from PySide6.QtCore import QEventLoop, QThread, QThreadPool, QTimer, Qt, qInstallMessageHandler
    from PySide6.QtGui import QIcon, QImage, QPixmap
    from PySide6.QtWidgets import QApplication, QFileIconProvider, QLabel

    _PYSIDE6_AVAILABLE = True
except ImportError:
    _PYSIDE6_AVAILABLE = False


@unittest.skipUnless(_PYSIDE6_AVAILABLE, "PySide6 is required for GUI icon thread-safety tests")
class GuiIconThreadSafetyTest(unittest.TestCase):
    _app: QApplication
    _qt_messages: list[tuple[str, str]]
    _prev_msg_handler = None

    @classmethod
    def setUpClass(cls) -> None:
        existing = QApplication.instance()
        cls._app = existing if isinstance(existing, QApplication) else QApplication([])
        cls._qt_messages = []

        def _capture_qt_message(msg_type, _context, message: str) -> None:
            cls._qt_messages.append((str(msg_type), message))

        cls._prev_msg_handler = qInstallMessageHandler(_capture_qt_message)

    @classmethod
    def tearDownClass(cls) -> None:
        QThreadPool.globalInstance().waitForDone(5000)
        qInstallMessageHandler(cls._prev_msg_handler)

    def setUp(self) -> None:
        from trackora.gui import utils

        QThreadPool.globalInstance().waitForDone(5000)
        self._qt_messages.clear()
        self._reset_icon_state(utils)

    def tearDown(self) -> None:
        from trackora.gui import utils

        QThreadPool.globalInstance().waitForDone(5000)
        self._reset_icon_state(utils)

    @staticmethod
    def _reset_icon_state(utils) -> None:
        utils._ICON_CACHE.clear()
        utils._MISSING_ICON_CACHE.clear()
        utils._PENDING_ICON_CALLBACKS.clear()
        utils._RESOLVING_ICONS.clear()
        utils._EXE_SEARCH_CACHE.clear()
        utils._SIGNALS = None

    def _run_until(self, predicate, timeout_ms: int = 4000) -> None:
        loop = QEventLoop()
        timer = QTimer()
        timer.setInterval(15)

        def _check() -> None:
            if predicate():
                timer.stop()
                loop.quit()

        timer.timeout.connect(_check)
        QTimer.singleShot(timeout_ms, loop.quit)
        timer.start()
        _check()
        if not predicate():
            loop.exec()
        timer.stop()

    def _assert_no_qt_warnings(self) -> None:
        warnings = [
            msg
            for msg_type, msg in self._qt_messages
            if "Warning" in msg_type
            or "Critical" in msg_type
            or "Fatal" in msg_type
            or "outside the GUI thread" in msg
        ]
        self.assertEqual(warnings, [], f"Unexpected Qt warnings/errors: {warnings}")

    def test_signals_initialized_on_main_thread_before_worker_runs(self) -> None:
        from trackora.gui import utils

        main_thread = self._app.thread()
        delivered: list[tuple[QThread, QPixmap | None]] = []

        self.assertIsNone(utils._SIGNALS)

        result = utils.get_app_icon(
            "Trackora",
            24,
            on_loaded=lambda pm: delivered.append((QThread.currentThread(), pm)),
        )
        self.assertIsNone(result)
        self.assertIsNotNone(utils._SIGNALS)
        self.assertEqual(utils._SIGNALS.thread(), main_thread)
        self.assertIs(utils._SIGNALS.parent(), self._app)

        self._run_until(lambda: len(delivered) == 1)
        self.assertEqual(len(delivered), 1)
        cb_thread, pixmap = delivered[0]
        self.assertEqual(cb_thread, main_thread)
        self.assertIsNotNone(pixmap)
        self.assertFalse(pixmap.isNull())
        self._assert_no_qt_warnings()

    def test_sync_resolver_rejects_worker_thread_and_returns_pixmap_on_main(self) -> None:
        from trackora.gui import utils

        errors: list[Exception] = []

        def _worker() -> None:
            try:
                utils._resolve_app_icon_sync("Trackora", 24)
            except Exception as exc:
                errors.append(exc)

        thread = threading.Thread(target=_worker)
        thread.start()
        thread.join(timeout=3)

        self.assertEqual(len(errors), 1)
        self.assertIsInstance(errors[0], RuntimeError)

        pixmap = utils.get_app_icon("Trackora", 24)
        self.assertIsNotNone(pixmap)
        self.assertFalse(pixmap.isNull())
        self.assertIn("Trackora_24", utils._ICON_CACHE)
        self._assert_no_qt_warnings()

    def test_get_signals_rejects_worker_thread_initialization(self) -> None:
        from trackora.gui import utils

        errors: list[Exception] = []

        def _worker() -> None:
            try:
                utils._get_signals()
            except Exception as exc:
                errors.append(exc)

        thread = threading.Thread(target=_worker)
        thread.start()
        thread.join(timeout=3)

        self.assertEqual(len(errors), 1)
        self.assertIsInstance(errors[0], RuntimeError)

    def test_worker_never_touches_qpixmap_qicon_or_qfileiconprovider_on_win32(self) -> None:
        from trackora.gui import utils

        main_thread = self._app.thread()
        prepare_threads: list[QThread] = []
        provider_threads: list[QThread] = []
        pixmap_threads: list[QThread] = []
        qicon_threads: list[QThread] = []
        delivered: list[tuple[str, QThread, QPixmap | None]] = []

        real_prepare = utils._prepare_icon_spec
        real_qpixmap = QPixmap
        real_qicon = QIcon

        class _ThreadCheckingProvider:
            IconType = QFileIconProvider.IconType

            def icon(self, arg):
                provider_threads.append(QThread.currentThread())
                return real_qicon(
                    str(
                        Path(__file__).resolve().parents[1]
                        / "trackora"
                        / "assets"
                        / "trackora_logo.png"
                    )
                )

        class _ThreadCheckingPixmap:
            @staticmethod
            def fromImage(img):
                pixmap_threads.append(QThread.currentThread())
                return real_qpixmap.fromImage(img)

        class _ThreadCheckingIcon:
            def __init__(self, *args, **kwargs):
                qicon_threads.append(QThread.currentThread())
                self._inner = real_qicon(*args, **kwargs)

            def __getattr__(self, item):
                return getattr(self._inner, item)

            @staticmethod
            def fromTheme(*args, **kwargs):
                qicon_threads.append(QThread.currentThread())
                return real_qicon.fromTheme(*args, **kwargs)

        def _wrapped_prepare(app_name: str, size: int, dpr: float = 1.0):
            prepare_threads.append(QThread.currentThread())
            return real_prepare(app_name, size, dpr)

        with tempfile.TemporaryDirectory() as tmpdir:
            dummy_exe = Path(tmpdir) / "FakeApp.exe"
            dummy_exe.write_bytes(b"MZ")

            png_file = Path(tmpdir) / "app_icon.png"
            sample_img = QImage(48, 48, QImage.Format.Format_ARGB32)
            sample_img.fill(Qt.GlobalColor.blue)
            self.assertTrue(sample_img.save(str(png_file)))

            def _fake_find_exe(name: str) -> str | None:
                if name == "FakeExeApp":
                    return str(dummy_exe)
                if name == "FakePngApp":
                    return str(png_file)
                return None

            with (
                patch.object(utils.sys, "platform", "win32"),
                patch.object(utils, "_prepare_icon_spec", side_effect=_wrapped_prepare),
                patch.object(utils, "_find_win32_exe_path", side_effect=_fake_find_exe),
                patch.object(utils, "_find_uwp_png_icon", return_value=None),
                patch.object(utils, "QFileIconProvider", _ThreadCheckingProvider),
                patch.object(utils, "QPixmap", _ThreadCheckingPixmap),
                patch.object(utils, "QIcon", _ThreadCheckingIcon),
            ):
                for app_name in ("desktop", "FakeExeApp", "FakePngApp"):
                    utils.get_app_icon(
                        app_name,
                        28,
                        on_loaded=lambda pm, n=app_name: delivered.append(
                            (n, QThread.currentThread(), pm)
                        ),
                    )

                self._run_until(lambda: len(delivered) == 3)

        self.assertEqual(len(delivered), 3)
        self.assertTrue(any(t != main_thread for t in prepare_threads))
        self.assertTrue(len(provider_threads) >= 2)
        self.assertTrue(all(t == main_thread for t in provider_threads))
        self.assertTrue(all(t == main_thread for t in pixmap_threads))
        self.assertTrue(all(t == main_thread for t in qicon_threads))
        for _name, cb_thread, pm in delivered:
            self.assertEqual(cb_thread, main_thread)
            self.assertIsNotNone(pm)
            self.assertFalse(pm.isNull())
        self._assert_no_qt_warnings()

    def test_worker_never_calls_qicon_from_theme_on_linux(self) -> None:
        from trackora.gui import utils
        import trackora.utils.app_names as app_names_mod

        main_thread = self._app.thread()
        prepare_threads: list[QThread] = []
        theme_calls: list[tuple[str, QThread]] = []
        delivered: list[tuple[str, QThread, QPixmap | None]] = []

        real_prepare = utils._prepare_icon_spec
        real_qicon = QIcon
        logo_path = str(
            Path(__file__).resolve().parents[1]
            / "trackora"
            / "assets"
            / "trackora_logo.png"
        )

        class _ThreadCheckingThemeIcon:
            def __init__(self, *args, **kwargs):
                self._inner = real_qicon(*args, **kwargs)

            def __getattr__(self, item):
                return getattr(self._inner, item)

            @staticmethod
            def fromTheme(name: str):
                theme_calls.append((name, QThread.currentThread()))
                if name in ("user-desktop", "custom-theme-icon"):
                    return real_qicon(logo_path)
                return real_qicon()

        def _wrapped_prepare(app_name: str, size: int, dpr: float = 1.0):
            prepare_threads.append(QThread.currentThread())
            return real_prepare(app_name, size, dpr)

        with tempfile.TemporaryDirectory() as tmpdir:
            abs_png = Path(tmpdir) / "snap_app.png"
            img = QImage(32, 32, QImage.Format.Format_ARGB32)
            img.fill(Qt.GlobalColor.green)
            self.assertTrue(img.save(str(abs_png)))

            fake_desktop_index = {
                "themeapp": ("ThemeApp", "custom-theme-icon"),
                "snapapp": ("SnapApp", str(abs_png)),
            }

            with (
                patch.object(utils.sys, "platform", "linux"),
                patch.object(utils, "_prepare_icon_spec", side_effect=_wrapped_prepare),
                patch.object(app_names_mod, "_get_linux_desktop_index", return_value=fake_desktop_index),
                patch.object(utils, "QIcon", _ThreadCheckingThemeIcon),
            ):
                for app_name in ("desktop", "themeapp", "snapapp"):
                    utils.get_app_icon(
                        app_name,
                        24,
                        on_loaded=lambda pm, n=app_name: delivered.append(
                            (n, QThread.currentThread(), pm)
                        ),
                    )

                self._run_until(lambda: len(delivered) == 3)

        self.assertEqual(len(delivered), 3)
        self.assertTrue(any(t != main_thread for t in prepare_threads))
        self.assertTrue(len(theme_calls) >= 2)
        self.assertTrue(all(t == main_thread for _name, t in theme_calls))
        for _name, cb_thread, pm in delivered:
            self.assertEqual(cb_thread, main_thread)
            self.assertIsNotNone(pm)
            self.assertFalse(pm.isNull())
        self._assert_no_qt_warnings()

    def test_duplicate_pending_callbacks_and_widget_label_rendering(self) -> None:
        from trackora.gui import utils

        main_thread = self._app.thread()
        lbl_a = QLabel()
        lbl_b = QLabel()
        delivered_threads: list[QThread] = []

        def _cb(label: QLabel):
            def _apply(pm: QPixmap | None) -> None:
                delivered_threads.append(QThread.currentThread())
                if pm and not pm.isNull():
                    label.setPixmap(pm)

            return _apply

        self.assertIsNone(utils.get_app_icon("Trackora", 32, on_loaded=_cb(lbl_a)))
        self.assertIsNone(utils.get_app_icon("Trackora", 32, on_loaded=_cb(lbl_b)))
        self.assertEqual(len(utils._PENDING_ICON_CALLBACKS["Trackora_32"]), 2)

        self._run_until(lambda: len(delivered_threads) == 2)

        self.assertEqual(delivered_threads, [main_thread, main_thread])
        self.assertFalse(lbl_a.pixmap().isNull())
        self.assertFalse(lbl_b.pixmap().isNull())
        self.assertNotIn("Trackora_32", utils._RESOLVING_ICONS)
        self.assertNotIn("Trackora_32", utils._PENDING_ICON_CALLBACKS)
        # Cached hit on synchronous re-fetch
        cached = utils.get_app_icon("Trackora", 32)
        self.assertIsNotNone(cached)
        self.assertFalse(cached.isNull())
        self._assert_no_qt_warnings()

    def test_worker_exception_cleans_up_pending_state_on_main_thread(self) -> None:
        from trackora.gui import utils

        main_thread = self._app.thread()
        received: list[tuple[QThread, QPixmap | None]] = []

        with patch.object(utils, "_prepare_icon_spec", side_effect=RuntimeError("boom")):
            utils.get_app_icon(
                "BrokenApp",
                24,
                on_loaded=lambda pm: received.append((QThread.currentThread(), pm)),
            )
            self._run_until(lambda: len(received) == 1)

        self.assertEqual(received, [(main_thread, None)])
        self.assertNotIn("BrokenApp_24", utils._RESOLVING_ICONS)
        self.assertIn("BrokenApp_24", utils._MISSING_ICON_CACHE)
        self._assert_no_qt_warnings()

    def test_linux_desktop_index_thread_safety(self) -> None:
        import trackora.utils.app_names as app_names_mod

        orig_cache = app_names_mod._LINUX_DESKTOP_CACHE
        app_names_mod._LINUX_DESKTOP_CACHE = None
        results: list[dict[str, tuple[str, str]]] = []
        try:
            with patch.object(app_names_mod.sys, "platform", "linux"):
                with patch.object(app_names_mod.os.path, "exists", return_value=True):
                    with patch.object(app_names_mod.glob, "glob", return_value=["/usr/share/applications/demo.desktop"]):
                        from io import StringIO

                        def _slow_open(*_args, **_kwargs):
                            time.sleep(0.05)
                            return StringIO("[Desktop Entry]\nName=Demo App\nIcon=demo-icon\n")

                        with patch("builtins.open", side_effect=_slow_open):
                            threads = [
                                threading.Thread(
                                    target=lambda: results.append(app_names_mod._get_linux_desktop_index())
                                )
                                for _ in range(4)
                            ]
                            for t in threads:
                                t.start()
                            for t in threads:
                                t.join(timeout=3)

            self.assertEqual(len(results), 4)
            for idx in results:
                self.assertEqual(idx.get("demo"), ("Demo App", "demo-icon"))
        finally:
            app_names_mod._LINUX_DESKTOP_CACHE = orig_cache
