"""Tests for dark-only ThemeManager and SettingsManager distraction limits."""

from __future__ import annotations

import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PySide6.QtGui import QColor
from PySide6.QtWidgets import QApplication

from trackora.gui.theme import DARK_THEMES, ThemeManager
from trackora.utils.settings import SettingsManager


def _luminance(hex_color: str) -> float:
    c = QColor(hex_color)
    return 0.2126 * c.redF() + 0.7152 * c.greenF() + 0.0722 * c.blueF()


class ThemeAndDistractionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
        cls._app = QApplication.instance() or QApplication([])

    def test_all_themes_are_dark_only(self) -> None:
        self.assertGreaterEqual(len(DARK_THEMES), 6)
        for theme_id, theme in DARK_THEMES.items():
            self.assertEqual(theme.id, theme_id)
            self.assertLess(_luminance(theme.bg), 0.12, f"{theme_id} bg is not dark")
            self.assertLess(_luminance(theme.card), 0.15, f"{theme_id} card is not dark")
            self.assertGreater(_luminance(theme.text_primary), 0.65, f"{theme_id} text_primary too dim")

    def test_theme_manager_switches_and_propagates_module_tokens(self) -> None:
        import trackora.gui.pages.dashboard as dash_mod
        import trackora.gui.dashboard_window as win_mod

        tm = ThemeManager()
        tm.set_theme("emerald_noir", persist=False)
        self.assertEqual(tm.theme_id, "emerald_noir")
        self.assertEqual(dash_mod._ACCENT, DARK_THEMES["emerald_noir"].accent)
        self.assertEqual(win_mod._BG, DARK_THEMES["emerald_noir"].bg)

        # Unknown theme falls back to midnight_blue
        tm.set_theme("nonexistent_light_theme", persist=False)
        self.assertEqual(tm.theme_id, "midnight_blue")
        self.assertEqual(dash_mod._ACCENT, DARK_THEMES["midnight_blue"].accent)

    def test_distraction_limits_crud_and_matching(self) -> None:
        with TemporaryDirectory() as tmp:
            sm = SettingsManager(settings_path=Path(tmp) / "settings.json")
            sm.load()
            self.assertEqual(sm.get_distraction_limits(), {})

            sm.set_distraction_limit("Discord", 30)
            sm.set_distraction_limit("YouTube", 45)
            self.assertEqual(sm.get_distraction_limits(), {"Discord": 30, "YouTube": 45})

            # Match by app_name (exact/case-insensitive) and by window_title token
            self.assertEqual(sm.match_distraction_limit("discord"), ("Discord", 30))
            self.assertEqual(
                sm.match_distraction_limit("Google Chrome", "YouTube - Watch"),
                ("YouTube", 45),
            )
            self.assertIsNone(sm.match_distraction_limit("VS Code", "main.py"))

            sm.remove_distraction_limit("discord")
            self.assertEqual(sm.get_distraction_limits(), {"YouTube": 45})


if __name__ == "__main__":
    unittest.main()
