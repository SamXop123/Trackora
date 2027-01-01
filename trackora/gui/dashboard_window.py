"""Main application window for Trackora.

Architecture: MainWindow → _Sidebar + QStackedWidget[pages]
Backend wiring: DashboardRepository → QTimer → DashboardPage.refresh/tick
"""

from __future__ import annotations

from pathlib import Path

from datetime import date, timedelta
from PySide6.QtCore import QEasingCurve, QPropertyAnimation, QRect, QRectF, QTimer, QVariantAnimation, Qt
from PySide6.QtGui import QAction, QBrush, QColor, QIcon, QLinearGradient, QPainter, QPen, QPixmap, QRadialGradient
from PySide6.QtWidgets import (
    QFrame, QGraphicsOpacityEffect, QHBoxLayout, QLabel,
    QMainWindow, QSizePolicy, QStackedWidget, QVBoxLayout, QWidget, QPushButton
)

from trackora.database.dashboard import DashboardRepository
from trackora.gui.pages import (
    ApplicationsPage, CalendarPage, DashboardPage,
    InsightsPage, ReportsPage, SettingsPage, TimelinePage,
)
from trackora.gui.ui_common import PageTransitionHelper

from trackora.gui.theme import theme_manager
from trackora.utils.paths import get_asset_path
from trackora.utils.settings import settings_manager
# ── Color tokens ─────────────────────────────────────────────────────────────
_BG = "#0d1117"
_SIDEBAR_BG = "#0f1419"
_SIDEBAR_BORDER = "#1a2332"
_TEXT_PRIMARY = "#e6edf5"
_TEXT_SECONDARY = "#8b9bb4"
_TEXT_MUTED = "#566a82"
_ACCENT = "#3b82f6"
_ACCENT_SOFT = "#2563eb"
_ACCENT_LIGHT = "#60a5fa"
_NAV_ACTIVE_BG = "#152035"
_NAV_HOVER_BG = "#121b28"


def _aqc(hex_color: str, alpha: int) -> QColor:
    c = QColor(hex_color)
    c.setAlpha(alpha)
    return c

# ── Navigation definitions ──────────────────────────────────────────────────
_NAV_ITEMS: list[tuple[str, str]] = [
    ("Dashboard",    "⌂"),
    ("Timeline",     "◔"),
    ("Calendar",     "▦"),
    ("Applications", "⊞"),
    ("Insights",     "◈"),
    ("Reports",      "◷"),
]


class _ToastPopup(QWidget):
    """Floating top-right notification toast for short-lived status messages."""

    def __init__(self, parent: QWidget | None = None) -> None:
        super().__init__(parent)
        self.setVisible(False)
        self.setAttribute(Qt.WidgetAttribute.WA_StyledBackground, True)
        self.setAttribute(Qt.WidgetAttribute.WA_TransparentForMouseEvents, True)
        self.setFixedWidth(260)

        self._opacity_effect = QGraphicsOpacityEffect(self)
        self._opacity_effect.setOpacity(0.0)
        self.setGraphicsEffect(self._opacity_effect)

        self._title = QLabel("Dashboard refreshed", self)
        self._title.setStyleSheet(
            f"color: {_TEXT_PRIMARY}; font-size: 11px; font-weight: 700; background: transparent; border: none;"
        )

        self._message = QLabel("Your dashboard has been updated.", self)
        self._message.setStyleSheet(
            "color: #b7f7cf; font-size: 10px; font-weight: 500; background: transparent; border: none;"
        )

        layout = QVBoxLayout(self)
        layout.setContentsMargins(14, 10, 14, 10)
        layout.setSpacing(2)
        layout.addWidget(self._title)
        layout.addWidget(self._message)

        self.setStyleSheet(
            "QWidget { background: rgba(10, 28, 18, 0.96); border: 1px solid rgba(52, 211, 153, 0.34); "
            "border-radius: 12px; }"
        )

        self._fade_in: QPropertyAnimation | None = None
        self._fade_out: QPropertyAnimation | None = None
        self._move_in: QPropertyAnimation | None = None
        self._move_out: QPropertyAnimation | None = None
        self._hide_timer = QTimer(self)
        self._hide_timer.setSingleShot(True)
        self._hide_timer.timeout.connect(self.hide_with_animation)

    def show_message(self, title: str, message: str, timeout_ms: int = 3000) -> None:
        self._hide_timer.stop()
        for anim in (self._fade_in, self._fade_out, self._move_in, self._move_out):
            if anim is not None:
                anim.stop()

        self._title.setText(title)
        self._message.setText(message)
        self.adjustSize()
        self.setVisible(True)
        self.raise_()

        final_geom = self.geometry()
        start_geom = QRect(final_geom.x(), final_geom.y() - 10, final_geom.width(), final_geom.height())
        self.setGeometry(start_geom)

        self._opacity_effect.setOpacity(0.0)
        self._fade_in = QPropertyAnimation(self._opacity_effect, b"opacity", self)
        self._fade_in.setDuration(220)
        self._fade_in.setStartValue(0.0)
        self._fade_in.setEndValue(1.0)
        self._fade_in.setEasingCurve(QEasingCurve.Type.OutCubic)
        self._fade_in.start()

        self._move_in = QPropertyAnimation(self, b"geometry", self)
        self._move_in.setDuration(220)
        self._move_in.setStartValue(start_geom)
        self._move_in.setEndValue(final_geom)
        self._move_in.setEasingCurve(QEasingCurve.Type.OutCubic)
        self._move_in.start()

        self._hide_timer.start(timeout_ms)

    def hide_with_animation(self) -> None:
        if not self.isVisible():
            return

        self._hide_timer.stop()
        for anim in (self._fade_in, self._fade_out, self._move_in, self._move_out):
            if anim is not None:
                anim.stop()

        current_geom = self.geometry()
        end_geom = QRect(current_geom.x(), current_geom.y() - 8, current_geom.width(), current_geom.height())

        self._fade_out = QPropertyAnimation(self._opacity_effect, b"opacity", self)
        self._fade_out.setDuration(200)
        self._fade_out.setStartValue(self._opacity_effect.opacity())
        self._fade_out.setEndValue(0.0)
        self._fade_out.setEasingCurve(QEasingCurve.Type.InCubic)
        self._fade_out.finished.connect(self._finish_hide)
        self._fade_out.start()

        self._move_out = QPropertyAnimation(self, b"geometry", self)
        self._move_out.setDuration(200)
        self._move_out.setStartValue(current_geom)
        self._move_out.setEndValue(end_geom)
        self._move_out.setEasingCurve(QEasingCurve.Type.InCubic)
        self._move_out.start()

    def _finish_hide(self) -> None:
        if self._opacity_effect.opacity() <= 0.05:
            self.setVisible(False)


class _NavButton(QWidget):
    """Sidebar navigation item with smooth ambient hover and active indicators."""

    def __init__(self, text: str, icon_char: str, index: int, callback, parent=None):
        super().__init__(parent)
        self._index = index
        self._callback = callback
        self._active = False
        self._hovered = False
        self._pressed = False
        self.setFixedHeight(44)
        self.setCursor(Qt.CursorShape.PointingHandCursor)
        self.setAttribute(Qt.WidgetAttribute.WA_Hover, True)

        # Ambient hover fade animation (150ms)
        self._hover_anim = QVariantAnimation(self)
        self._hover_anim.setDuration(150)
        self._hover_anim.setStartValue(0.0)
        self._hover_anim.setEndValue(1.0)
        self._hover_anim.valueChanged.connect(self._on_anim_value_changed)

        layout = QHBoxLayout(self)
        layout.setContentsMargins(16, 0, 16, 0)
        layout.setSpacing(14)

        self._icon = QLabel(icon_char)
        self._icon.setFixedWidth(24)
        self._icon.setAlignment(Qt.AlignmentFlag.AlignCenter)
        layout.addWidget(self._icon)

        self._label = QLabel(text)
        layout.addWidget(self._label)
        layout.addStretch(1)
        self._apply_style()

    def set_active(self, active: bool):
        if self._active != active:
            self._active = active
            self._apply_style()
            self.update()

    def _apply_style(self):
        if self._active:
            text_c, icon_c = _TEXT_PRIMARY, _ACCENT
        elif self._hovered:
            text_c, icon_c = _TEXT_PRIMARY, _TEXT_SECONDARY
        else:
            text_c, icon_c = _TEXT_SECONDARY, _TEXT_MUTED

        self._icon.setStyleSheet(
            f"color: {icon_c}; font-size: 20px; background: transparent; border: none;"
        )
        self._label.setStyleSheet(
            f"color: {text_c}; font-size: 12px; font-weight: 500; "
            f"background: transparent; border: none;"
        )

    def _on_anim_value_changed(self, val: float):
        self.update()

    def paintEvent(self, event):
        painter = QPainter(self)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)

        # Draw ambient background & subtle border
        r_val = float(self._hover_anim.currentValue() or 0.0)
        if self._active:
            active_c = QColor(_NAV_ACTIVE_BG)
            bg_color = active_c if not self._pressed else active_c.darker(115)
            border_color = _aqc(_ACCENT, int(255 * 0.22))
        else:
            # Animate from transparent to hover background color
            alpha = int(255 * r_val)
            hover_c = QColor(_NAV_HOVER_BG)
            bg_color = QColor(hover_c.red(), hover_c.green(), hover_c.blue(), alpha)
            if self._pressed:
                bg_color = bg_color.darker(115)
            border_color = _aqc(_TEXT_SECONDARY, int(255 * 0.06 * r_val))

        painter.setBrush(QBrush(bg_color))
        painter.setPen(QPen(border_color, 1.0))
        
        rect = QRectF(0.5, 0.5, self.width() - 1, self.height() - 1)
        painter.drawRoundedRect(rect, 8.0, 8.0)

        # Draw active indicator line on the left
        if self._active:
            painter.setBrush(QBrush(QColor(_ACCENT)))
            painter.setPen(Qt.PenStyle.NoPen)
            painter.drawRoundedRect(QRectF(3, 11, 3, self.height() - 22), 1.5, 1.5)

        painter.end()

    def enterEvent(self, event):
        self._hovered = True
        self._apply_style()
        self._hover_anim.stop()
        self._hover_anim.setDirection(QVariantAnimation.Direction.Forward)
        self._hover_anim.start()

    def leaveEvent(self, event):
        self._hovered = False
        self._pressed = False
        self._apply_style()
        self._hover_anim.stop()
        self._hover_anim.setDirection(QVariantAnimation.Direction.Backward)
        self._hover_anim.start()

    def mousePressEvent(self, event):
        if event.button() == Qt.MouseButton.LeftButton:
            self._pressed = True
            self.update()
            self._callback(self._index)

    def mouseReleaseEvent(self, event):
        if self._pressed:
            self._pressed = False
            self.update()


class _QuoteCard(QWidget):
    """Custom quote card displaying a motivational message with a premium glowing ray decoration."""

    def __init__(self, parent=None):
        super().__init__(parent)
        self.setFixedHeight(120)
        
        ql = QVBoxLayout(self)
        ql.setContentsMargins(16, 14, 16, 25)
        ql.setSpacing(6)

        qm = QLabel("❝")
        qm.setStyleSheet(
            f"color: {_ACCENT}; font-size: 24px; font-weight: bold; background: transparent; border: none;"
        )
        ql.addWidget(qm)

        qt = QLabel("Focus is the\nfoundation of\nmeaningful progress.")
        qt.setWordWrap(True)
        qt.setStyleSheet(
            f"color: {_TEXT_SECONDARY}; font-size: 11px; font-weight: 500; "
            f"background: transparent; border: none; line-height: 1.4;"
        )
        ql.addWidget(qt)
        ql.addStretch(1)

    def paintEvent(self, event):
        painter = QPainter(self)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)
        
        rect = QRectF(0, 0, self.width(), self.height())
        painter.setBrush(QBrush(QColor(255, 255, 255, 4)))
        painter.setPen(QPen(QColor(255, 255, 255, 8), 1))
        painter.drawRoundedRect(rect.adjusted(0.5, 0.5, -0.5, -0.5), 12, 12)
        
        y = self.height() - 22
        w = self.width()
        
        line_grad = QLinearGradient(0, y, w, y)
        line_grad.setColorAt(0, _aqc(_ACCENT, 0))
        line_grad.setColorAt(0.3, _aqc(_ACCENT, 30))
        line_grad.setColorAt(0.5, _aqc(_ACCENT, 200))
        line_grad.setColorAt(0.7, _aqc(_ACCENT, 30))
        line_grad.setColorAt(1, _aqc(_ACCENT, 0))
        
        painter.setPen(QPen(QBrush(line_grad), 1.5))
        painter.drawLine(15, y, w - 15, y)
        
        cx, cy = w / 2, y
        for radius, alpha in [(12, 20), (7, 60), (3, 180), (1.5, 255)]:
            orb_grad = QRadialGradient(cx, cy, radius)
            orb_grad.setColorAt(0, _aqc(_ACCENT, alpha))
            orb_grad.setColorAt(1, _aqc(_ACCENT, 0))
            painter.setBrush(QBrush(orb_grad))
            painter.setPen(Qt.PenStyle.NoPen)
            painter.drawEllipse(QRectF(cx - radius, cy - radius, radius * 2, radius * 2))
            
        painter.end()


class _Sidebar(QWidget):
    """Vertical navigation sidebar."""

    def __init__(self, navigate_callback, parent=None):
        super().__init__(parent)
        self.setFixedWidth(185)
        self.setSizePolicy(QSizePolicy.Policy.Fixed, QSizePolicy.Policy.Expanding)
        self.setAttribute(Qt.WidgetAttribute.WA_StyledBackground, True)
        self.setStyleSheet(
            f"background: {_SIDEBAR_BG}; border-right: 1px solid {_SIDEBAR_BORDER};"
        )

        layout = QVBoxLayout(self)
        layout.setContentsMargins(10, 18, 10, 14)
        layout.setSpacing(3)

        # Branding
        brand_container = QWidget()
        brand_container.setStyleSheet("background: transparent;")
        brand_container_layout = QVBoxLayout(brand_container)
        brand_container_layout.setContentsMargins(8, 0, 8, 12)
        brand_container_layout.setSpacing(0)

        brand_row = QHBoxLayout()
        brand_row.setSpacing(10)
        brand_row.setContentsMargins(0, 0, 0, 0)

        brand_icon = QLabel()
        logo_path = get_asset_path("trackora_logo.png")
        if logo_path.exists():
            px = QPixmap(str(logo_path))
            brand_icon.setPixmap(px.scaled(26, 26, Qt.AspectRatioMode.KeepAspectRatio, Qt.TransformationMode.SmoothTransformation))
        else:
            brand_icon.setText("◉")
            brand_icon.setStyleSheet(
                f"color: {_ACCENT}; font-size: 18px; background: transparent; border: none;"
            )
        brand_row.addWidget(brand_icon)

        brand_text = QLabel("Trackora")
        brand_text.setStyleSheet(
            f"color: {_TEXT_PRIMARY}; font-size: 16px; font-weight: 800; "
            f"letter-spacing: 0.05em; background: transparent; border: none;"
        )
        brand_row.addWidget(brand_text)
        brand_row.addStretch(1)
        brand_container_layout.addLayout(brand_row)

        divider = QFrame()
        divider.setFrameShape(QFrame.Shape.HLine)
        divider.setFrameShadow(QFrame.Shadow.Plain)
        divider.setFixedHeight(1)
        divider.setStyleSheet(f"background-color: {_SIDEBAR_BORDER}; border: none; margin-top: 12px;")
        brand_container_layout.addWidget(divider)

        layout.addWidget(brand_container)
        layout.addSpacing(12)

        # Nav items
        self._buttons: list[_NavButton] = []
        for i, (label, icon) in enumerate(_NAV_ITEMS):
            btn = _NavButton(label, icon, i, navigate_callback)
            self._buttons.append(btn)
            layout.addWidget(btn)

        layout.addStretch(1)

        # Quote
        quote_card = _QuoteCard()
        layout.addWidget(quote_card)
        layout.addSpacing(12)

        # Settings
        settings_btn = _NavButton("Settings", "⚙", len(_NAV_ITEMS), navigate_callback)
        self._buttons.append(settings_btn)
        layout.addWidget(settings_btn)
        self.set_active(0)

    def set_active(self, index: int):
        for btn in self._buttons:
            btn.set_active(btn._index == index)


class MainWindow(QMainWindow):
    """Top-level Trackora application window."""

    def __init__(self, *, database_path: Path, refresh_seconds: int):
        super().__init__()
        self._repository = DashboardRepository(database_path)
        self._refresh_seconds = refresh_seconds
        self._selected_date = date.today()
        self._distraction_alerted: set[tuple[date, str]] = set()
        self._distraction_tick_counter = 0

        self.setWindowTitle("Trackora")
        logo_path = get_asset_path("trackora_logo.png")
        if logo_path.exists():
            self.setWindowIcon(QIcon(str(logo_path)))
        self.resize(1280, 820)
        self.setMinimumSize(1024, 680)

        self._build_layout()
        self._apply_base_style()
        self._start_timers()
        self._refresh_dashboard()
        self._setup_tray_icon()

    def _build_layout(self):
        root = QWidget(self)
        self.setCentralWidget(root)
        root_layout = QHBoxLayout(root)
        root_layout.setContentsMargins(0, 0, 0, 0)
        root_layout.setSpacing(0)

        self._sidebar = _Sidebar(self._on_nav_click)
        root_layout.addWidget(self._sidebar)

        self._stack = QStackedWidget()
        root_layout.addWidget(self._stack, 1)

        self._dashboard_page = DashboardPage()
        self._dashboard_page.set_repository(self._repository)
        self._dashboard_page.date_changed.connect(self._on_dashboard_date_changed)
        self._dashboard_page.reset_date_requested.connect(self._on_dashboard_reset_date)
        self._dashboard_page.custom_date_selected.connect(self._on_dashboard_custom_date_selected)
        self._dashboard_page.view_all_requested.connect(lambda: self._on_nav_click(3))
        self._dashboard_page.app_settings_changed.connect(self._on_data_reset)
        self._stack.addWidget(self._dashboard_page)      # 0

        self._timeline_page = TimelinePage()
        self._timeline_page.set_repository(self._repository)
        self._stack.addWidget(self._timeline_page)       # 1

        self._calendar_page = CalendarPage()
        self._calendar_page.set_repository(self._repository)
        self._stack.addWidget(self._calendar_page)       # 2

        self._apps_page = ApplicationsPage()
        self._apps_page.set_repository(self._repository)
        self._apps_page.app_settings_changed.connect(self._on_data_reset)
        self._stack.addWidget(self._apps_page)           # 3

        self._insights_page = InsightsPage()
        self._insights_page.set_repository(self._repository)
        self._stack.addWidget(self._insights_page)       # 4

        self._reports_page = ReportsPage()
        self._reports_page.set_repository(self._repository)
        self._stack.addWidget(self._reports_page)         # 5
        
        self._settings_page = SettingsPage()
        self._settings_page.set_repository(self._repository)
        self._settings_page.data_reset_requested.connect(self._on_data_reset)
        self._settings_page.theme_selected.connect(self._on_theme_changed)
        self._settings_page.distraction_limits_changed.connect(self._on_distraction_limits_changed)
        self._stack.addWidget(self._settings_page)        # 6

        self._page_transitions = PageTransitionHelper(self._stack, duration_ms=120, parent=self)

        self._refresh_toast = _ToastPopup(root)
        self._position_refresh_toast()

        self._stack.setCurrentIndex(0)

    def _on_data_reset(self) -> None:
        """Handle data reset or settings changes: clear caches and reload all page views."""
        self._repository.invalidate_cache()
        self._calendar_page.clear_cache()
        snapshot = self._repository.load_snapshot(self._selected_date)
        self._dashboard_page.refresh(snapshot)
        self._timeline_page.refresh_data()
        self._calendar_page.refresh_data()
        self._apps_page.refresh_data()
        self._insights_page.refresh_data()
        self._reports_page.refresh_data()
        self._settings_page.refresh_data()

    def _position_refresh_toast(self) -> None:
        if not hasattr(self, "_refresh_toast"):
            return

        toast = self._refresh_toast
        toast.adjustSize()
        x = max(12, self.width() - toast.width() - 18)
        toast.move(x, 18)

    def _show_refresh_toast(self) -> None:
        self._position_refresh_toast()
        self._refresh_toast.show_message(
            "Dashboard refreshed",
            "Your dashboard has been updated.",
            timeout_ms=3000,
        )

    def resizeEvent(self, event):
        super().resizeEvent(event)
        self._position_refresh_toast()

    def _on_nav_click(self, index: int):
        if 0 <= index < self._stack.count():
            if index == self._stack.currentIndex():
                return
            # Reset timeline pagination to default 50 sessions when navigating away or switching tabs
            if index != 1 or self._stack.currentIndex() != 1:
                self._timeline_page.reset_pagination()

            self._sidebar.set_active(index)
            self._stack.setCurrentIndex(index)
            # Schedule page data refresh on next tick so UI tab switch is instantaneous (0ms perceived lag)
            QTimer.singleShot(0, lambda idx=index: self._refresh_page_data(idx))

    def _refresh_page_data(self, index: int):
        if self._stack.currentIndex() != index:
            return
        if index == 0:
            snapshot = self._repository.load_snapshot(self._selected_date)
            self._dashboard_page.refresh(snapshot)
        elif index == 1:
            self._timeline_page.refresh_data()
        elif index == 2:
            self._calendar_page.refresh_data()
        elif index == 3:
            self._apps_page.refresh_data()
        elif index == 4:
            self._insights_page.refresh_data()
        elif index == 5:
            self._reports_page.refresh_data()
        elif index == 6:
            self._settings_page.refresh_data()

    def _start_timers(self):
        self._refresh_timer = QTimer(self)
        self._refresh_timer.timeout.connect(self._refresh_dashboard)
        self._refresh_timer.start(self._refresh_seconds * 1000)

        self._tick_timer = QTimer(self)
        self._tick_timer.timeout.connect(self._on_tick)
        self._tick_timer.start(1000)

    def _on_distraction_limits_changed(self) -> None:
        self._distraction_alerted.clear()

    def _on_theme_changed(self, theme_id: str) -> None:
        theme_manager.set_theme(theme_id)
        self._apply_base_style()
        self._apply_tray_menu_style()
        old_central = self.centralWidget()
        self._build_layout()
        if old_central is not None:
            old_central.deleteLater()
        self._sidebar.set_active(6)
        self._stack.setCurrentIndex(6)
        self._settings_page.select_tab("General")
        self._refresh_dashboard()

    def _on_tick(self):
        self._dashboard_page.tick_active_session()
        self._distraction_tick_counter += 1
        if self._distraction_tick_counter >= 5:
            self._distraction_tick_counter = 0
            self._check_distraction_alerts()

    def _check_distraction_alerts(self) -> None:
        if not bool(settings_manager.get("desktop_notifications")):
            return
        if settings_manager.is_tracking_paused():
            return
        if not settings_manager.get_distraction_limits():
            return
        try:
            today = date.today()
            snapshot = self._repository.load_snapshot(today)
        except Exception:
            return
        active = snapshot.active_app
        if active is None:
            return
        matched = settings_manager.match_distraction_limit(active.app_name, active.window_title or "")
        if not matched:
            return
        rule_name, limit_minutes = matched
        if (today, rule_name) in self._distraction_alerted:
            return
        total_seconds = 0
        for item in snapshot.top_apps:
            item_match = settings_manager.match_distraction_limit(item.app_name)
            if item_match and item_match[0] == rule_name:
                total_seconds += item.duration_seconds
        if total_seconds < limit_minutes * 60:
            return

        self._distraction_alerted.add((today, rule_name))
        used_mins = max(1, total_seconds // 60)
        title = f"Distraction Limit Reached: {rule_name}"
        body = f"You've spent {used_mins}m on {rule_name} today (limit: {limit_minutes}m)."
        self._send_desktop_notification(title, body, warning=True, timeout_ms=6000)

    def _on_dashboard_date_changed(self, offset: int):
        self._selected_date += timedelta(days=offset)
        if self._selected_date > date.today():
            self._selected_date = date.today()
        self._refresh_dashboard()

    def _on_dashboard_reset_date(self):
        self._selected_date = date.today()
        self._refresh_dashboard()
        self._show_refresh_toast()

    def _on_dashboard_custom_date_selected(self, selected_date):
        if selected_date > date.today():
            selected_date = date.today()
        self._selected_date = selected_date
        self._refresh_dashboard()

    def _refresh_dashboard(self):
        from trackora.utils.logging import log_info, log_error
        try:
            cur = self._stack.currentIndex()
            if cur == 0:
                snapshot = self._repository.load_snapshot(self._selected_date)
                self._dashboard_page.refresh(snapshot)
            elif cur == 1:
                self._timeline_page.refresh_data()
            elif cur == 2:
                self._calendar_page.refresh_data()
            elif cur == 3:
                self._apps_page.refresh_data()
            elif cur == 4:
                self._insights_page.refresh_data()
            elif cur == 5:
                self._reports_page.refresh_data()
            elif cur == 6:
                self._settings_page.refresh_data()
        except Exception as exc:
            log_error(f"refresh exception if any: {exc}")

    def _apply_base_style(self):
        self.setStyleSheet(
            f"QMainWindow, QWidget {{ background: {_BG}; color: {_TEXT_PRIMARY}; "
            f"font-family: 'Inter', 'Cantarell', 'Segoe UI', sans-serif; }}"
        )

    def _apply_tray_menu_style(self) -> None:
        if not hasattr(self, "_tray_menu"):
            return
        t = theme_manager.current
        self._tray_menu.setStyleSheet(f"""
            QMenu {{
                background-color: {t.card};
                border: 1px solid {t.card_border};
                border-radius: 6px;
                padding: 3px;
                font-family: 'Inter', 'Segoe UI', sans-serif;
            }}
            QMenu::item {{
                background-color: transparent;
                color: {t.text_primary};
                padding: 5px 12px;
                border-radius: 4px;
                font-size: 12px;
                font-weight: 500;
                margin: 1px 1px;
            }}
            QMenu::item:selected {{
                background-color: {t.nav_active_bg};
                color: #ffffff;
            }}
            QMenu::separator {{
                height: 1px;
                background-color: {t.card_border};
                margin: 3px 4px;
            }}
        """)

    def _setup_tray_icon(self):
        from PySide6.QtWidgets import QSystemTrayIcon, QMenu
        from PySide6.QtGui import QAction

        self._force_quit = False

        # Create tray icon
        self._tray_icon = QSystemTrayIcon(self)
        self._tray_icon.setToolTip("Trackora")
        logo_path = get_asset_path("trackora_logo.png")
        if logo_path.exists():
            self._tray_icon.setIcon(QIcon(str(logo_path)))
        else:
            self._tray_icon.setIcon(self.windowIcon())

        # Create clean, stable tray context menu
        self._tray_menu = QMenu(self)
        self._apply_tray_menu_style()

        self._tray_menu.aboutToShow.connect(self._update_tray_menu)
        self._update_tray_menu()

        self._tray_icon.setContextMenu(self._tray_menu)
        self._tray_icon.activated.connect(self._on_tray_activated)
        self._tray_icon.show()

    def _update_tray_menu(self):
        self._tray_menu.clear()
        logo_path = get_asset_path("trackora_logo.png")

        # Open Dashboard Action
        open_action = QAction("Open Dashboard", self)
        if logo_path.exists():
            open_action.setIcon(QIcon(str(logo_path)))
        open_action.triggered.connect(self._restore_window)
        self._tray_menu.addAction(open_action)

        self._tray_menu.addSeparator()

        if settings_manager.is_tracking_paused():
            rem = settings_manager.get_pause_remaining_seconds()
            if rem == float("inf"):
                status_text = "⏸️ Tracking Paused (Until Resumed)"
            elif rem is not None:
                from trackora.utils.formatting import format_duration_live
                status_text = f"⏸️ Tracking Paused ({format_duration_live(int(rem))} remaining)"
            else:
                status_text = "⏸️ Tracking Paused"

            status_act = QAction(status_text, self)
            status_act.setEnabled(False)
            self._tray_menu.addAction(status_act)

            resume_action = QAction("▶ Resume Tracking", self)
            resume_action.triggered.connect(self._on_tray_resume)
            self._tray_menu.addAction(resume_action)
        else:
            status_act = QAction("🟢 Tracking Active", self)
            status_act.setEnabled(False)
            self._tray_menu.addAction(status_act)

            pause_menu = self._tray_menu.addMenu("⏸ Pause Tracking")
            pause_menu.setStyleSheet(self._tray_menu.styleSheet())

            for label, minutes in [("15 Minutes", 15), ("30 Minutes", 30), ("1 Hour", 60), ("Until Resumed", None)]:
                act = QAction(f"Pause for {label}" if minutes else "Pause Until Resumed", self)
                act.triggered.connect(lambda _, m=minutes: self._on_tray_pause(m))
                pause_menu.addAction(act)

        self._tray_menu.addSeparator()

        # Quit Trackora Action
        quit_action = QAction("Quit Trackora", self)
        quit_action.triggered.connect(self._quit_application)
        self._tray_menu.addAction(quit_action)

    def _on_tray_pause(self, minutes: int | None):
        settings_manager.pause_tracking(minutes)
        self._refresh_dashboard()

    def _on_tray_resume(self):
        settings_manager.resume_tracking()
        self._refresh_dashboard()

    def _restore_window(self):
        self.showNormal()
        self.activateWindow()

    def _quit_application(self):
        self._force_quit = True
        from PySide6.QtWidgets import QApplication
        QApplication.quit()

    def _on_tray_activated(self, reason):
        from PySide6.QtWidgets import QSystemTrayIcon
        from PySide6.QtGui import QCursor
        import sys

        if reason == QSystemTrayIcon.ActivationReason.Context:
            if sys.platform == "win32":
                import ctypes
                try:
                    # Bring window handle to foreground so tray menu receives focus
                    ctypes.windll.user32.SetForegroundWindow(int(self.winId()))
                except Exception:
                    pass
            self._tray_menu.popup(QCursor.pos())
        elif reason in (QSystemTrayIcon.ActivationReason.Trigger, QSystemTrayIcon.ActivationReason.DoubleClick):
            if self.isVisible() and not self.isMinimized() and self.isActiveWindow():
                self.hide()
            else:
                self._restore_window()

    def _send_desktop_notification(
        self,
        title: str,
        message: str,
        *,
        warning: bool = False,
        timeout_ms: int = 4000,
    ) -> None:
        """Send an OS-level desktop notification (WinRT toast on Windows, tray notification on Linux)."""
        import sys

        if sys.platform == "win32":
            try:
                from trackora.windows.notifications import send_windows_notification
                logo_path = get_asset_path("trackora_logo.png")
                if send_windows_notification(title, message, logo_path):
                    return
            except Exception:
                pass

        from PySide6.QtWidgets import QSystemTrayIcon
        if not hasattr(self, "_tray_icon") or not QSystemTrayIcon.supportsMessages():
            return
        icon = (
            QSystemTrayIcon.MessageIcon.Warning
            if warning
            else QSystemTrayIcon.MessageIcon.Information
        )
        self._tray_icon.showMessage(title, message, icon, timeout_ms)

    def _notify_user(self, title: str, message: str, timeout_ms: int = 2000) -> None:
        """Show a desktop tray notification if enabled in user preferences."""
        settings_manager.load()
        if not bool(settings_manager.get("desktop_notifications")):
            return
        self._send_desktop_notification(title, message, warning=False, timeout_ms=timeout_ms)

    def closeEvent(self, event):
        settings_manager.load()
        minimize_to_tray = bool(settings_manager.get("minimize_to_tray"))
        if self._force_quit or not minimize_to_tray:
            if hasattr(self, "_tray_icon"):
                self._tray_icon.hide()
            event.accept()
            from PySide6.QtWidgets import QApplication
            QApplication.quit()
        else:
            event.ignore()
            self.hide()
            self._notify_user(
                "Trackora is still running",
                "Minimized to the system tray. Trackora is continuing to track your window time in the background.",
                timeout_ms=2000,
            )
