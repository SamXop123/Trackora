from __future__ import annotations

import os
import sys
import tempfile
import unittest
from datetime import date
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")

from trackora.windows.notifications import build_toast_xml, send_windows_notification


class WindowsNotificationsTest(unittest.TestCase):
    def test_build_toast_xml_escapes_special_characters(self) -> None:
        xml = build_toast_xml(
            "Distraction Limit Reached: R&D <Test>",
            "You've spent 4m on \"App\" today (limit: 2m).",
        )
        self.assertIn("Distraction Limit Reached: R&amp;D &lt;Test&gt;", xml)
        self.assertIn("&quot;App&quot;", xml)
        self.assertIn("You&#x27;ve spent 4m", xml)

    def test_send_windows_notification_returns_false_on_non_windows(self) -> None:
        with patch.object(sys, "platform", "linux"):
            self.assertFalse(send_windows_notification("Title", "Body", async_dispatch=False))

    def test_send_windows_notification_dispatches_winrt_toast(self) -> None:
        with patch.object(sys, "platform", "win32"), patch(
            "trackora.windows.notifications._ensure_aumid_registered"
        ) as reg_mock, patch(
            "trackora.windows.notifications.subprocess.run",
            return_value=SimpleNamespace(returncode=0),
        ) as run_mock:
            ok = send_windows_notification("Title", "Body", async_dispatch=False)
            self.assertTrue(ok)
            reg_mock.assert_called_once()
            run_mock.assert_called_once()
            cmd = run_mock.call_args.args[0]
            self.assertEqual(cmd[0], "powershell")
            self.assertIn("-EncodedCommand", cmd)

    def test_distraction_alert_uses_windows_notification_and_never_in_app_toast(self) -> None:
        from trackora.gui.dashboard_window import MainWindow
        from trackora.utils.settings import settings_manager

        fake_snapshot = SimpleNamespace(
            active_app=SimpleNamespace(app_name="Antigravity", window_title="Editor"),
            top_apps=[SimpleNamespace(app_name="Antigravity", duration_seconds=240)],
        )

        win = MainWindow.__new__(MainWindow)
        win._distraction_alerted = set()
        win._repository = MagicMock()
        win._repository.load_snapshot.return_value = fake_snapshot
        win._refresh_toast = MagicMock()
        win._tray_icon = MagicMock()

        with patch.object(sys, "platform", "win32"), patch.object(
            settings_manager, "get", side_effect=lambda k: True if k == "desktop_notifications" else None
        ), patch.object(
            settings_manager, "is_tracking_paused", return_value=False
        ), patch.object(
            settings_manager, "get_distraction_limits", return_value={"Antigravity": 2}
        ), patch.object(
            settings_manager, "match_distraction_limit", return_value=("Antigravity", 2)
        ), patch(
            "trackora.windows.notifications.send_windows_notification", return_value=True
        ) as win_toast_mock:
            win._check_distraction_alerts()

        win_toast_mock.assert_called_once()
        title_arg, body_arg = win_toast_mock.call_args.args[:2]
        self.assertEqual(title_arg, "Distraction Limit Reached: Antigravity")
        self.assertIn("4m", body_arg)
        self.assertIn("limit: 2m", body_arg)
        win._refresh_toast.show_message.assert_not_called()
        self.assertIn((date.today(), "Antigravity"), win._distraction_alerted)
