from __future__ import annotations

import importlib
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

REPO_ROOT = Path(__file__).resolve().parents[1]


class WindowsPackageLayoutTest(unittest.TestCase):
    def test_windows_package_resides_inside_trackora(self) -> None:
        self.assertFalse((REPO_ROOT / "windows").exists())
        windows_pkg = REPO_ROOT / "trackora" / "windows"
        self.assertTrue(windows_pkg.is_dir())
        for filename in ("__init__.py", "daemon.py", "startup.py", "tracker.py"):
            self.assertTrue(
                (windows_pkg / filename).is_file(),
                f"Expected module file missing: {windows_pkg / filename}",
            )

    def test_windows_submodules_import_from_trackora_namespace(self) -> None:
        for mod_name in (
            "trackora.windows",
            "trackora.windows.daemon",
        ):
            mod = importlib.import_module(mod_name)
            self.assertIsNotNone(mod)

    @unittest.skipUnless(sys.platform == "win32", "Windows startup/tracker modules require win32 APIs")
    def test_windows_native_submodules_import_from_trackora_namespace(self) -> None:
        for mod_name in (
            "trackora.windows.startup",
            "trackora.windows.tracker",
        ):
            mod = importlib.import_module(mod_name)
            self.assertIsNotNone(mod)

    @unittest.skipUnless(sys.platform == "win32", "WindowsNativeWindowStateProvider requires win32 APIs")
    def test_get_default_provider_returns_native_provider_on_win32(self) -> None:
        from trackora.window_state import DummyWindowStateProvider, get_default_provider
        from trackora.windows.tracker import WindowsNativeWindowStateProvider

        with patch.object(sys, "platform", "win32"):
            provider = get_default_provider()

        self.assertIsInstance(provider, WindowsNativeWindowStateProvider)
        self.assertNotIsInstance(provider, DummyWindowStateProvider)

    def test_get_default_provider_returns_json_provider_on_linux(self) -> None:
        from trackora.window_state import JSONFileWindowStateProvider, get_default_provider

        sample_path = REPO_ROOT / "current_window.json"
        with patch.object(sys, "platform", "linux"):
            provider = get_default_provider(sample_path)

        self.assertIsInstance(provider, JSONFileWindowStateProvider)
        self.assertEqual(provider.path, sample_path)
