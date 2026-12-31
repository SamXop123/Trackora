"""Dark-only theme registry and live token propagation for Trackora GUI."""

from __future__ import annotations

import sys
from dataclasses import dataclass

from PySide6.QtCore import QObject, Signal
from PySide6.QtGui import QColor, QPalette
from PySide6.QtWidgets import QApplication

from trackora.utils.settings import settings_manager


@dataclass(frozen=True)
class DarkTheme:
    id: str
    name: str
    subtitle: str
    bg: str
    card: str
    card_lighter: str
    card_border: str
    sidebar_bg: str
    sidebar_border: str
    nav_active_bg: str
    nav_hover_bg: str
    text_primary: str
    text_secondary: str
    text_muted: str
    accent: str
    accent_soft: str
    accent_light: str


DARK_THEMES: dict[str, DarkTheme] = {
    "midnight_blue": DarkTheme(
        id="midnight_blue",
        name="Midnight Observatory",
        subtitle="Classic deep navy with electric blue",
        bg="#0d1117",
        card="#141a23",
        card_lighter="#171f2a",
        card_border="#1c2735",
        sidebar_bg="#0f1419",
        sidebar_border="#1a2332",
        nav_active_bg="#152035",
        nav_hover_bg="#121b28",
        text_primary="#e6edf5",
        text_secondary="#8b9bb4",
        text_muted="#566a82",
        accent="#3b82f6",
        accent_soft="#2563eb",
        accent_light="#60a5fa",
    ),
    "emerald_noir": DarkTheme(
        id="emerald_noir",
        name="Emerald Noir",
        subtitle="Crisp obsidian with electric emerald",
        bg="#0b0f12",
        card="#12181d",
        card_lighter="#172026",
        card_border="#1d2b29",
        sidebar_bg="#0d1216",
        sidebar_border="#182422",
        nav_active_bg="#102922",
        nav_hover_bg="#131e21",
        text_primary="#edf5f2",
        text_secondary="#8fa3b0",
        text_muted="#5a6e7a",
        accent="#10b981",
        accent_soft="#059669",
        accent_light="#34d399",
    ),
    "cyber_amethyst": DarkTheme(
        id="cyber_amethyst",
        name="Cyber Amethyst",
        subtitle="Deep obsidian with vibrant violet",
        bg="#0c0a14",
        card="#141122",
        card_lighter="#1a162c",
        card_border="#262040",
        sidebar_bg="#0e0c18",
        sidebar_border="#201a36",
        nav_active_bg="#21183d",
        nav_hover_bg="#161228",
        text_primary="#ede9fe",
        text_secondary="#9e95bd",
        text_muted="#645b82",
        accent="#8b5cf6",
        accent_soft="#7c3aed",
        accent_light="#a78bfa",
    ),
    "crimson_carbon": DarkTheme(
        id="crimson_carbon",
        name="Crimson Carbon",
        subtitle="Neutral carbon with vivid rose-crimson",
        bg="#0c0c10",
        card="#14141a",
        card_lighter="#1b1b23",
        card_border="#2a2028",
        sidebar_bg="#0e0e13",
        sidebar_border="#221a20",
        nav_active_bg="#2c1520",
        nav_hover_bg="#19161e",
        text_primary="#f3f4f8",
        text_secondary="#9aa1b2",
        text_muted="#636a7a",
        accent="#f43f5e",
        accent_soft="#e11d48",
        accent_light="#fb7185",
    ),
    "amber_obsidian": DarkTheme(
        id="amber_obsidian",
        name="Solar Obsidian",
        subtitle="Cool pitch-dark with bright amber gold",
        bg="#0b0d12",
        card="#13161e",
        card_lighter="#191d28",
        card_border="#262833",
        sidebar_bg="#0d1016",
        sidebar_border="#1e212b",
        nav_active_bg="#292112",
        nav_hover_bg="#161a24",
        text_primary="#f3f4f6",
        text_secondary="#98a2b3",
        text_muted="#616b7c",
        accent="#f59e0b",
        accent_soft="#d97706",
        accent_light="#fbbf24",
    ),
    "monochrome_slate": DarkTheme(
        id="monochrome_slate",
        name="Arctic Cyan",
        subtitle="Deep graphite with crisp sky-cyan",
        bg="#0a0e14",
        card="#111722",
        card_lighter="#17202e",
        card_border="#1e2b3d",
        sidebar_bg="#0c1118",
        sidebar_border="#192433",
        nav_active_bg="#11273b",
        nav_hover_bg="#131d2b",
        text_primary="#f0f6fc",
        text_secondary="#8ea4bd",
        text_muted="#5a708a",
        accent="#0ea5e9",
        accent_soft="#0284c7",
        accent_light="#38bdf8",
    ),
}

DEFAULT_THEME_ID = "midnight_blue"

_THEME_MODULES = (
    "trackora.gui.app",
    "trackora.gui.app_deep_dive",
    "trackora.gui.dashboard_window",
    "trackora.gui.ui_common",
    "trackora.gui.pages.applications",
    "trackora.gui.pages.calendar",
    "trackora.gui.pages.dashboard",
    "trackora.gui.pages.insights",
    "trackora.gui.pages.reports",
    "trackora.gui.pages.settings",
    "trackora.gui.pages.timeline",
    "trackora.charts.daily_usage_chart",
    "trackora.charts.weekly_usage_chart",
)


class ThemeManager(QObject):
    """Manages the active dark theme and syncs module color tokens."""

    theme_changed = Signal(str)

    def __init__(self) -> None:
        super().__init__()
        saved = settings_manager.get("theme")
        self._theme_id = saved if saved in DARK_THEMES else DEFAULT_THEME_ID

    @property
    def theme_id(self) -> str:
        return self._theme_id

    @property
    def current(self) -> DarkTheme:
        return DARK_THEMES.get(self._theme_id, DARK_THEMES[DEFAULT_THEME_ID])

    def accent_qcolor(self, alpha: int = 255) -> QColor:
        c = QColor(self.current.accent)
        c.setAlpha(alpha)
        return c

    def set_theme(self, theme_id: str, *, persist: bool = True) -> None:
        if theme_id not in DARK_THEMES:
            theme_id = DEFAULT_THEME_ID
        self._theme_id = theme_id
        if persist:
            settings_manager.set("theme", theme_id)
        self.apply_to_modules()
        self.apply_to_application()
        self.theme_changed.emit(theme_id)

    def apply_to_modules(self) -> None:
        t = self.current
        updates = {
            "_BG": t.bg,
            "_CARD": t.card,
            "_CARD_LIGHTER": t.card_lighter,
            "_CARD_BORDER": t.card_border,
            "_SIDEBAR_BG": t.sidebar_bg,
            "_SIDEBAR_BORDER": t.sidebar_border,
            "_NAV_ACTIVE_BG": t.nav_active_bg,
            "_NAV_HOVER_BG": t.nav_hover_bg,
            "_TEXT_PRIMARY": t.text_primary,
            "_TEXT_SECONDARY": t.text_secondary,
            "_TEXT_MUTED": t.text_muted,
            "_ACCENT": t.accent,
            "_ACCENT_SOFT": t.accent_soft,
            "_ACCENT_LIGHT": t.accent_light,
        }
        for mod_name in _THEME_MODULES:
            mod = sys.modules.get(mod_name)
            if mod is None:
                continue
            for attr, val in updates.items():
                if hasattr(mod, attr):
                    setattr(mod, attr, val)

    def apply_to_application(self) -> None:
        app = QApplication.instance()
        if not isinstance(app, QApplication):
            return
        t = self.current
        pal = QPalette()
        pal.setColor(QPalette.ColorRole.Window, QColor(t.bg))
        pal.setColor(QPalette.ColorRole.WindowText, QColor(t.text_primary))
        pal.setColor(QPalette.ColorRole.Base, QColor(t.card))
        pal.setColor(QPalette.ColorRole.AlternateBase, QColor(t.card_lighter))
        pal.setColor(QPalette.ColorRole.Text, QColor(t.text_primary))
        pal.setColor(QPalette.ColorRole.Button, QColor(t.card))
        pal.setColor(QPalette.ColorRole.ButtonText, QColor(t.text_primary))
        pal.setColor(QPalette.ColorRole.Highlight, QColor(t.accent))
        pal.setColor(QPalette.ColorRole.HighlightedText, QColor("#ffffff"))
        app.setPalette(pal)


theme_manager = ThemeManager()
