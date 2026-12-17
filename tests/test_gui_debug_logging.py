from __future__ import annotations

import contextlib
import importlib
import io
import json
import os
import sys
import tempfile
import types
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

from trackora.utils import logging as logging_utils
from trackora.utils.settings import SettingsManager


@contextlib.contextmanager
def _import_gui_app_module():
    """Import ``trackora.gui.app`` using real PySide6 or lightweight module stubs."""
    prev_scale_factor = os.environ.get("QT_SCALE_FACTOR")
    try:
        import PySide6  # noqa: F401
        import trackora.gui.app as app_mod

        yield app_mod
        return
    except ImportError:
        pass

    pyside6_mod = types.ModuleType("PySide6")
    qtcore_mod = types.ModuleType("PySide6.QtCore")
    qtgui_mod = types.ModuleType("PySide6.QtGui")
    qtwidgets_mod = types.ModuleType("PySide6.QtWidgets")
    dashboard_mod = types.ModuleType("trackora.gui.dashboard_window")

    class _DummyQt:
        class WindowType:
            Dialog = 1
            CustomizeWindowHint = 2
            WindowTitleHint = 4
            WindowCloseButtonHint = 8

        class HighDpiScaleFactorRoundingPolicy:
            PassThrough = 0

    class _DummyDialogCode:
        Accepted = 1
        Rejected = 0

    class _DummyQDialog:
        DialogCode = _DummyDialogCode

        def __init__(self, *_args, **_kwargs) -> None:
            pass

        def exec(self) -> int:
            return _DummyDialogCode.Rejected

    class _DummyWidget:
        def __init__(self, *_args, **_kwargs) -> None:
            pass

    qtcore_mod.Qt = _DummyQt
    qtgui_mod.QFont = MagicMock()
    qtgui_mod.QFontDatabase = MagicMock()
    qtgui_mod.QGuiApplication = MagicMock()
    qtgui_mod.QIcon = MagicMock()

    qtwidgets_mod.QApplication = MagicMock()
    qtwidgets_mod.QDialog = _DummyQDialog
    qtwidgets_mod.QVBoxLayout = _DummyWidget
    qtwidgets_mod.QHBoxLayout = _DummyWidget
    qtwidgets_mod.QLabel = _DummyWidget
    qtwidgets_mod.QPushButton = _DummyWidget
    qtwidgets_mod.QTextEdit = _DummyWidget
    qtwidgets_mod.QMessageBox = MagicMock()

    pyside6_mod.QtCore = qtcore_mod
    pyside6_mod.QtGui = qtgui_mod
    pyside6_mod.QtWidgets = qtwidgets_mod
    dashboard_mod.MainWindow = MagicMock()

    stub_modules = {
        "PySide6": pyside6_mod,
        "PySide6.QtCore": qtcore_mod,
        "PySide6.QtGui": qtgui_mod,
        "PySide6.QtWidgets": qtwidgets_mod,
        "trackora.gui.dashboard_window": dashboard_mod,
    }

    existing_app_mod = sys.modules.pop("trackora.gui.app", None)
    try:
        with patch.dict(sys.modules, stub_modules):
            app_mod = importlib.import_module("trackora.gui.app")
            yield app_mod
    finally:
        sys.modules.pop("trackora.gui.app", None)
        if existing_app_mod is not None:
            sys.modules["trackora.gui.app"] = existing_app_mod
        if prev_scale_factor is None:
            os.environ.pop("QT_SCALE_FACTOR", None)
        else:
            os.environ["QT_SCALE_FACTOR"] = prev_scale_factor


class LoggingDebugTest(unittest.TestCase):
    def setUp(self) -> None:
        self._prev_debug = logging_utils.is_debug_enabled()
        logging_utils.set_debug_enabled(False)

    def tearDown(self) -> None:
        logging_utils.set_debug_enabled(self._prev_debug)

    def test_log_debug_is_silent_when_disabled(self) -> None:
        stdout = io.StringIO()
        stderr = io.StringIO()
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            logging_utils.log_debug("hidden debug message")

        self.assertEqual(stdout.getvalue(), "")
        self.assertEqual(stderr.getvalue(), "")

    def test_log_debug_writes_when_enabled(self) -> None:
        logging_utils.set_debug_enabled(True)
        stdout = io.StringIO()
        stderr = io.StringIO()
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            logging_utils.log_debug("visible debug message")

        self.assertEqual(stdout.getvalue(), "[Trackora] [DEBUG] visible debug message\n")
        self.assertEqual(stderr.getvalue(), "")


class SettingsDebugConfigTest(unittest.TestCase):
    def test_enable_debug_logging_defaults_false_and_persists(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            settings_path = Path(temp) / "settings.json"
            manager = SettingsManager(settings_path=settings_path)
            self.assertFalse(manager.get("enable_debug_logging"))

            manager.set("enable_debug_logging", True)
            reloaded = SettingsManager(settings_path=settings_path)
            self.assertTrue(reloaded.get("enable_debug_logging"))

    def test_invalid_enable_debug_logging_type_falls_back_to_false(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            settings_path = Path(temp) / "settings.json"
            settings_path.write_text(
                json.dumps({"enable_debug_logging": "yes"}),
                encoding="utf-8",
            )
            manager = SettingsManager(settings_path=settings_path)
            self.assertFalse(manager.get("enable_debug_logging"))


class GuiEntrypointDebugLoggingTest(unittest.TestCase):
    def setUp(self) -> None:
        self._prev_debug = logging_utils.is_debug_enabled()
        logging_utils.set_debug_enabled(False)

    def tearDown(self) -> None:
        logging_utils.set_debug_enabled(self._prev_debug)

    def _run_main(
        self,
        argv: list[str],
        settings_data: dict[str, object] | None = None,
        service_active: bool = True,
    ) -> tuple[int, str, str, MagicMock]:
        with tempfile.TemporaryDirectory() as temp, _import_gui_app_module() as app_mod:
            root = Path(temp)
            settings_path = root / "settings.json"
            if settings_data is not None:
                settings_path.write_text(json.dumps(settings_data), encoding="utf-8")
            manager = SettingsManager(settings_path=settings_path)

            qapp_instance = MagicMock()
            qapp_instance.exec.return_value = 0
            qapp_cls = MagicMock(return_value=qapp_instance)
            window_instance = MagicMock()
            window_cls = MagicMock(return_value=window_instance)
            dialog_instance = MagicMock()
            dialog_instance.exec.return_value = app_mod.QDialog.DialogCode.Rejected
            dialog_cls = MagicMock(return_value=dialog_instance)

            missing_asset = root / "missing_asset"
            stdout = io.StringIO()
            stderr = io.StringIO()

            with (
                patch("trackora.utils.settings.settings_manager", manager),
                patch("trackora.utils.lock.TrackoraInstanceLock") as lock_cls,
                patch.object(app_mod, "QApplication", qapp_cls),
                patch.object(app_mod, "MainWindow", window_cls),
                patch.object(app_mod, "ServiceStatusDialog", dialog_cls),
                patch.object(app_mod, "is_service_active", return_value=service_active),
                patch.object(app_mod, "try_start_service", return_value=False),
                patch.object(app_mod, "get_asset_path", return_value=missing_asset),
                patch.object(app_mod, "default_database_path", return_value=root / "trackora.db"),
                patch.object(app_mod.subprocess, "run"),
                patch.object(app_mod.time, "sleep"),
                contextlib.redirect_stdout(stdout),
                contextlib.redirect_stderr(stderr),
            ):
                lock_cls.return_value.acquire.return_value = True
                exit_code = app_mod.main(argv)

            return exit_code, stdout.getvalue(), stderr.getvalue(), window_instance

    def test_default_launch_produces_clean_terminal_output(self) -> None:
        exit_code, stdout, stderr, window = self._run_main([])

        self.assertEqual(exit_code, 0)
        self.assertEqual(stdout, "")
        self.assertEqual(stderr, "")
        window.show.assert_called_once()

    def test_cli_debug_flag_prints_debug_logs(self) -> None:
        exit_code, stdout, stderr, window = self._run_main(["--debug"])

        self.assertEqual(exit_code, 0)
        self.assertEqual(stderr, "")
        self.assertIn("[Trackora] [DEBUG] Main entrypoint reached", stdout)
        self.assertIn("[Trackora] [DEBUG] is_service_active 1: True", stdout)
        self.assertIn("[Trackora] [DEBUG] Initializing MainWindow...", stdout)
        self.assertIn("[Trackora] [DEBUG] Showing MainWindow...", stdout)
        self.assertIn("[Trackora] [DEBUG] Running app.exec()...", stdout)
        self.assertIn("[Trackora] [DEBUG] app.exec finished with: 0", stdout)
        window.show.assert_called_once()

    def test_settings_enable_debug_logging_prints_debug_logs(self) -> None:
        exit_code, stdout, stderr, window = self._run_main(
            [],
            settings_data={"enable_debug_logging": True},
        )

        self.assertEqual(exit_code, 0)
        self.assertEqual(stderr, "")
        self.assertIn("[Trackora] [DEBUG] Main entrypoint reached", stdout)
        self.assertIn("[Trackora] [DEBUG] Running app.exec()...", stdout)
        window.show.assert_called_once()

    def test_default_launch_after_debug_run_resets_to_clean_output(self) -> None:
        _, debug_stdout, _, _ = self._run_main(["--debug"])
        self.assertNotEqual(debug_stdout, "")

        exit_code, default_stdout, default_stderr, _ = self._run_main([])
        self.assertEqual(exit_code, 0)
        self.assertEqual(default_stdout, "")
        self.assertEqual(default_stderr, "")

    def test_inactive_service_dialog_path_respects_debug_gate(self) -> None:
        exit_code, default_stdout, _, _ = self._run_main([], service_active=False)
        self.assertEqual(exit_code, 0)
        self.assertEqual(default_stdout, "")

        exit_code, debug_stdout, _, _ = self._run_main(["--debug"], service_active=False)
        self.assertEqual(exit_code, 0)
        self.assertIn("[Trackora] [DEBUG] Showing ServiceStatusDialog...", debug_stdout)
        self.assertIn("[Trackora] [DEBUG] Dialog not accepted. Exiting with 0.", debug_stdout)
