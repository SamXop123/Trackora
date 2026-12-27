from __future__ import annotations

import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

from trackora.models.window_state import WindowState
from trackora.x11.session import is_x11_desktop_env, is_x11_session
from trackora.x11.tracker import (
    X11WindowStateProvider,
    _decode_wm_class_bytes,
    _parse_xprop_active_window,
    _parse_xprop_string_value,
    _parse_xprop_wm_class,
)

REPO_ROOT = Path(__file__).resolve().parents[1]


class X11MintSupportTest(unittest.TestCase):
    def test_mint_packaging_files_exist(self) -> None:
        mint_dir = REPO_ROOT / "mint"
        self.assertTrue((mint_dir / "build-deb.sh").is_file())
        self.assertTrue((mint_dir / "install.sh").is_file())
        self.assertTrue((mint_dir / "uninstall.sh").is_file())
        self.assertTrue((mint_dir / "systemd" / "trackora.service").is_file())
        self.assertTrue((mint_dir / "autostart" / "trackora-daemon.desktop").is_file())

    def test_is_x11_session_detection(self) -> None:
        # Linux Mint Cinnamon / MATE / XFCE on X11
        self.assertTrue(
            is_x11_session(
                env={"DISPLAY": ":0", "XDG_SESSION_TYPE": "x11", "XDG_CURRENT_DESKTOP": "X-Cinnamon"},
                platform="linux",
            )
        )
        # X11 without XDG_SESSION_TYPE explicitly set
        self.assertTrue(
            is_x11_session(env={"DISPLAY": ":0"}, platform="linux")
        )
        # Fedora GNOME Wayland must NOT trigger X11 mode
        self.assertFalse(
            is_x11_session(
                env={"DISPLAY": ":0", "WAYLAND_DISPLAY": "wayland-0", "XDG_SESSION_TYPE": "wayland"},
                platform="linux",
            )
        )
        # Headless CI without DISPLAY
        self.assertFalse(is_x11_session(env={}, platform="linux"))
        # Windows must never trigger X11 mode
        self.assertFalse(
            is_x11_session(env={"DISPLAY": ":0", "XDG_SESSION_TYPE": "x11"}, platform="win32")
        )

    def test_desktop_env_helper(self) -> None:
        self.assertEqual(
            is_x11_desktop_env({"XDG_CURRENT_DESKTOP": "X-Cinnamon"}),
            "x-cinnamon",
        )

    def test_get_default_provider_routing_preserves_wayland_and_windows(self) -> None:
        from trackora.window_state import JSONFileWindowStateProvider, get_default_provider

        # On Linux X11 with default state_path=None -> selects X11WindowStateProvider
        with patch.object(sys, "platform", "linux"), patch.dict(
            os.environ,
            {"DISPLAY": ":0", "XDG_SESSION_TYPE": "x11"},
            clear=True,
        ):
            provider = get_default_provider(None)
            self.assertIsInstance(provider, X11WindowStateProvider)
            provider.close()

        # On Linux Wayland -> keeps JSONFileWindowStateProvider
        with patch.object(sys, "platform", "linux"), patch.dict(
            os.environ,
            {
                "HOME": str(REPO_ROOT),
                "USERPROFILE": str(REPO_ROOT),
                "XDG_DATA_HOME": str(REPO_ROOT),
                "DISPLAY": ":0",
                "WAYLAND_DISPLAY": "wayland-0",
                "XDG_SESSION_TYPE": "wayland",
            },
            clear=True,
        ):
            provider = get_default_provider(None)
            self.assertIsInstance(provider, JSONFileWindowStateProvider)

        # Explicit state_path always uses JSONFileWindowStateProvider even on X11
        with patch.object(sys, "platform", "linux"), patch.dict(
            os.environ,
            {"DISPLAY": ":0", "XDG_SESSION_TYPE": "x11"},
            clear=True,
        ):
            explicit = REPO_ROOT / "current_window.json"
            provider = get_default_provider(explicit)
            self.assertIsInstance(provider, JSONFileWindowStateProvider)
            self.assertEqual(provider.path, explicit)

    def test_wm_class_and_xprop_parsers(self) -> None:
        self.assertEqual(_decode_wm_class_bytes(b"nemo\x00Nemo\x00"), ("nemo", "Nemo"))
        self.assertEqual(_decode_wm_class_bytes(b"firefox\x00firefox-esr\x00"), ("firefox", "firefox-esr"))
        self.assertEqual(_parse_xprop_active_window("_NET_ACTIVE_WINDOW(WINDOW): window id # 0x2a00007"), 0x2A00007)
        self.assertIsNone(_parse_xprop_active_window("_NET_ACTIVE_WINDOW(WINDOW): window id # 0x0"))
        self.assertEqual(_parse_xprop_wm_class('WM_CLASS(STRING) = "xed", "Xed"'), ("xed", "Xed"))
        self.assertEqual(_parse_xprop_string_value('_NET_WM_NAME(UTF8_STRING) = "Notes - xed"'), "Notes - xed")

    def test_x11_provider_xprop_fallback_handles_apps_desktop_and_lockscreen(self) -> None:
        provider = X11WindowStateProvider(idle_threshold_sec=300.0)
        provider._x11 = None  # Force xprop fallback path for platform-independent test

        with patch.object(sys, "platform", "linux"), patch.dict(
            os.environ, {"DISPLAY": ":0"}, clear=True
        ), patch.object(provider, "_get_x11_idle_seconds", return_value=5.0):
            with patch.object(
                provider,
                "_get_window_via_xprop",
                return_value=(0x1234, "nemo", "Nemo", "Home", False, False),
            ):
                res = provider.get_window_state()
                self.assertIsNone(res.error)
                self.assertIsInstance(res.state, WindowState)
                assert res.state is not None
                self.assertEqual(res.state.app, "nemo")
                self.assertEqual(res.state.title, "Home")

            # Desktop window on Cinnamon (nemo-desktop)
            with patch.object(
                provider,
                "_get_window_via_xprop",
                return_value=(0x2222, "nemo-desktop", "Nemo-desktop", "Desktop", True, False),
            ):
                res = provider.get_window_state()
                self.assertIsNone(res.error)
                assert res.state is not None
                self.assertEqual(res.state.app, "Desktop")

            # Cinnamon screensaver lock screen
            with patch.object(
                provider,
                "_get_window_via_xprop",
                return_value=(0x3333, "cinnamon-screensaver", "Cinnamon-screensaver", "", False, False),
            ):
                res = provider.get_window_state()
                self.assertIsNone(res.state)
                self.assertIn("locked", (res.error or "").lower())

            # Idle AFK threshold
        with patch.object(sys, "platform", "linux"), patch.dict(
            os.environ, {"DISPLAY": ":0"}, clear=True
        ), patch.object(provider, "_get_x11_idle_seconds", return_value=310.0):
            res = provider.get_window_state()
            self.assertIsNone(res.state)
            self.assertIn("idle", (res.error or "").lower())
