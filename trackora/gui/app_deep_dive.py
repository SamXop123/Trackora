"""App Deep-Dive Modal — single-application analytics, title breakdown, and quick controls."""

from __future__ import annotations

from typing import TYPE_CHECKING

from PySide6.QtCore import QRectF, Qt, Signal
from PySide6.QtGui import QBrush, QColor, QLinearGradient, QPainter, QPen, QPixmap
from PySide6.QtWidgets import (
    QComboBox,
    QDialog,
    QFrame,
    QHBoxLayout,
    QLabel,
    QMessageBox,
    QPushButton,
    QScrollArea,
    QSizePolicy,
    QToolTip,
    QVBoxLayout,
    QWidget,
)

from trackora.database.dashboard import APP_CATEGORIES, _get_default_app_category
from trackora.gui.utils import get_app_icon
from trackora.models.dashboard import AppDeepDiveData, DailyUsageSummary, WindowTitleSummary
from trackora.utils.formatting import format_duration_compact
from trackora.utils.settings import settings_manager

if TYPE_CHECKING:
    from trackora.database.dashboard import DashboardRepository

_BG = "#0d1117"
_CARD = "#141a23"
_CARD_LIGHTER = "#171f2a"
_CARD_BORDER = "#1c2735"
_TEXT_PRIMARY = "#e6edf5"
_TEXT_SECONDARY = "#8b9bb4"
_TEXT_MUTED = "#566a82"
_ACCENT = "#3b82f6"
_ACCENT_SOFT = "#2563eb"
_ACCENT_LIGHT = "#60a5fa"
_GREEN = "#34d399"
_RED = "#ef4444"
_ORANGE = "#f59e0b"


def _rgba(hex_color: str, alpha: float) -> str:
    c = QColor(hex_color)
    return f"rgba({c.red()}, {c.green()}, {c.blue()}, {alpha})"


def _format_hour_range(hour: int | None) -> str:
    if hour is None or not (0 <= hour <= 23):
        return "—"

    def _fmt(h: int) -> str:
        h = h % 24
        if h == 0:
            return "12 AM"
        if h < 12:
            return f"{h} AM"
        if h == 12:
            return "12 PM"
        return f"{h - 12} PM"

    return f"{_fmt(hour)} – {_fmt(hour + 1)}"


class _ModalCard(QFrame):
    def __init__(self, parent: QWidget | None = None) -> None:
        super().__init__(parent)
        self.setObjectName("deepDiveCard")
        self.setFrameShape(QFrame.Shape.NoFrame)
        self.setStyleSheet(
            f"QFrame#deepDiveCard {{ background: {_CARD}; border: 1px solid {_CARD_BORDER}; border-radius: 12px; }}"
        )


class _RangeChip(QPushButton):
    def __init__(self, label: str, days: int, callback, parent: QWidget | None = None) -> None:
        super().__init__(label, parent)
        self._days = days
        self._active = False
        self.setCursor(Qt.CursorShape.PointingHandCursor)
        self.setFixedHeight(28)
        self.clicked.connect(lambda: callback(self._days))
        self._apply_style()

    def set_active(self, active: bool) -> None:
        self._active = active
        self._apply_style()

    def _apply_style(self) -> None:
        if self._active:
            self.setStyleSheet(
                f"QPushButton {{ background: {_ACCENT_SOFT}; color: {_TEXT_PRIMARY}; "
                f"border: 1px solid {_ACCENT}; border-radius: 7px; padding: 0 12px; "
                f"font-size: 11px; font-weight: 600; }}"
            )
        else:
            self.setStyleSheet(
                f"QPushButton {{ background: {_CARD_LIGHTER}; color: {_TEXT_SECONDARY}; "
                f"border: 1px solid {_CARD_BORDER}; border-radius: 7px; padding: 0 12px; "
                f"font-size: 11px; font-weight: 500; }}"
                f"QPushButton:hover {{ color: {_TEXT_PRIMARY}; border-color: {_ACCENT}; }}"
            )


class _MetricTile(QFrame):
    def __init__(self, caption: str, parent: QWidget | None = None) -> None:
        super().__init__(parent)
        self.setObjectName("deepDiveMetric")
        self.setStyleSheet(
            f"QFrame#deepDiveMetric {{ background: {_CARD}; border: 1px solid {_CARD_BORDER}; border-radius: 10px; }}"
        )
        lo = QVBoxLayout(self)
        lo.setContentsMargins(12, 10, 12, 10)
        lo.setSpacing(2)

        cap = QLabel(caption.upper())
        cap.setStyleSheet(
            f"color: {_TEXT_MUTED}; font-size: 9px; font-weight: 700; letter-spacing: 0.09em; "
            f"background: transparent; border: none;"
        )
        lo.addWidget(cap)

        self._val = QLabel("—")
        self._val.setStyleSheet(
            f"color: {_TEXT_PRIMARY}; font-size: 15px; font-weight: 700; "
            f"background: transparent; border: none;"
        )
        lo.addWidget(self._val)

        self._sub = QLabel("")
        self._sub.setStyleSheet(
            f"color: {_TEXT_SECONDARY}; font-size: 10px; background: transparent; border: none;"
        )
        lo.addWidget(self._sub)

    def set_value(self, value: str, sub: str = "") -> None:
        self._val.setText(value)
        self._sub.setText(sub)
        self._sub.setVisible(bool(sub))


class _SevenDayTrendChart(QWidget):
    """Compact 7-day daily usage bar chart with hover tooltips."""

    def __init__(self, parent: QWidget | None = None) -> None:
        super().__init__(parent)
        self._days: list[DailyUsageSummary] = []
        self._bar_rects: list[tuple[QRectF, DailyUsageSummary]] = []
        self._hover_idx: int = -1
        self.setFixedHeight(140)
        self.setMouseTracking(True)

    def set_data(self, days: list[DailyUsageSummary]) -> None:
        self._days = days
        self._hover_idx = -1
        self.update()

    def mouseMoveEvent(self, event) -> None:
        pos = event.position()
        hit = -1
        for i, (rect, item) in enumerate(self._bar_rects):
            # Include full column vertical slice for smoother hover
            hit_rect = QRectF(rect.x() - 4, 0, rect.width() + 8, self.height())
            if hit_rect.contains(pos):
                hit = i
                tip = f"{item.day.strftime('%a, %b %d')}  ·  {format_duration_compact(item.duration_seconds)}"
                QToolTip.showText(event.globalPosition().toPoint(), tip, self)
                break
        if hit == -1:
            QToolTip.hideText()
        if hit != self._hover_idx:
            self._hover_idx = hit
            self.update()

    def leaveEvent(self, event) -> None:
        if self._hover_idx != -1:
            self._hover_idx = -1
            self.update()
        super().leaveEvent(event)

    def paintEvent(self, event) -> None:
        painter = QPainter(self)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)

        w, h = float(self.width()), float(self.height())
        pad_l, pad_r, pad_t, pad_b = 8.0, 8.0, 22.0, 30.0
        cw = max(1.0, w - pad_l - pad_r)
        ch = max(1.0, h - pad_t - pad_b)

        self._bar_rects = []
        if not self._days:
            painter.end()
            return

        n = len(self._days)
        max_sec = max((d.duration_seconds for d in self._days), default=0)
        peak_idx = max(range(n), key=lambda idx: self._days[idx].duration_seconds) if max_sec > 0 else -1

        # Baseline
        base_y = pad_t + ch
        painter.setPen(QPen(QColor(_CARD_BORDER), 1.0))
        painter.drawLine(int(pad_l), int(base_y), int(w - pad_r), int(base_y))

        slot_w = cw / max(n, 1)
        bar_w = min(28.0, slot_w * 0.54)

        font = self.font()
        font.setPointSizeF(8.0)

        for i, item in enumerate(self._days):
            cx = pad_l + slot_w * i + slot_w / 2.0
            bx = cx - bar_w / 2.0
            ratio = (item.duration_seconds / max_sec) if max_sec > 0 else 0.0
            bh = max(4.0, ch * ratio) if item.duration_seconds > 0 else 2.0
            by = base_y - bh
            rect = QRectF(bx, by, bar_w, bh)
            self._bar_rects.append((rect, item))

            is_peak = i == peak_idx
            is_hover = i == self._hover_idx

            if item.duration_seconds <= 0:
                painter.setBrush(QBrush(QColor("#1e293b")))
            elif is_peak or is_hover:
                grad = QLinearGradient(bx, by, bx, base_y)
                grad.setColorAt(0.0, QColor(_ACCENT_LIGHT))
                grad.setColorAt(1.0, QColor(_ACCENT))
                painter.setBrush(QBrush(grad))
            else:
                grad = QLinearGradient(bx, by, bx, base_y)
                grad.setColorAt(0.0, QColor(_ACCENT))
                grad.setColorAt(1.0, QColor(_ACCENT_SOFT))
                painter.setBrush(QBrush(grad))

            painter.setPen(Qt.PenStyle.NoPen)
            painter.drawRoundedRect(rect, 4.0, 4.0)

            # Duration label above peak or hovered bar
            if item.duration_seconds > 0 and (is_peak or is_hover):
                font.setBold(True)
                painter.setFont(font)
                painter.setPen(QPen(QColor(_TEXT_PRIMARY)))
                lbl_rect = QRectF(cx - slot_w / 2.0, by - 18.0, slot_w, 16.0)
                painter.drawText(
                    lbl_rect,
                    Qt.AlignmentFlag.AlignCenter,
                    format_duration_compact(item.duration_seconds),
                )

            # X-axis day label
            font.setBold(item.label == "Today")
            painter.setFont(font)
            painter.setPen(QPen(QColor(_TEXT_PRIMARY if item.label == "Today" else _TEXT_MUTED)))
            day_short = "Today" if item.label == "Today" else item.day.strftime("%a")
            painter.drawText(
                QRectF(cx - slot_w / 2.0, base_y + 4.0, slot_w, 22.0),
                Qt.AlignmentFlag.AlignCenter,
                day_short,
            )

        painter.end()


class _PeakHoursChart(QWidget):
    """Compact 24-hour distribution bar chart highlighting peak usage hour."""

    def __init__(self, parent: QWidget | None = None) -> None:
        super().__init__(parent)
        self._hours: list[int] = [0] * 24
        self._bar_rects: list[tuple[QRectF, int, int]] = []
        self._hover_hr: int = -1
        self.setFixedHeight(140)
        self.setMouseTracking(True)

    def set_data(self, hours: list[int]) -> None:
        self._hours = list(hours) if len(hours) == 24 else [0] * 24
        self._hover_hr = -1
        self.update()

    def mouseMoveEvent(self, event) -> None:
        pos = event.position()
        hit = -1
        for rect, hr, sec in self._bar_rects:
            hit_rect = QRectF(rect.x() - 2, 0, rect.width() + 4, self.height())
            if hit_rect.contains(pos):
                hit = hr
                tip = f"{_format_hour_range(hr)}  ·  {format_duration_compact(sec)}"
                QToolTip.showText(event.globalPosition().toPoint(), tip, self)
                break
        if hit == -1:
            QToolTip.hideText()
        if hit != self._hover_hr:
            self._hover_hr = hit
            self.update()

    def leaveEvent(self, event) -> None:
        if self._hover_hr != -1:
            self._hover_hr = -1
            self.update()
        super().leaveEvent(event)

    def paintEvent(self, event) -> None:
        painter = QPainter(self)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)

        w, h = float(self.width()), float(self.height())
        pad_l, pad_r, pad_t, pad_b = 8.0, 8.0, 22.0, 30.0
        cw = max(1.0, w - pad_l - pad_r)
        ch = max(1.0, h - pad_t - pad_b)

        base_y = pad_t + ch
        painter.setPen(QPen(QColor(_CARD_BORDER), 1.0))
        painter.drawLine(int(pad_l), int(base_y), int(w - pad_r), int(base_y))

        max_sec = max(self._hours, default=0)
        peak_hr = max(range(24), key=lambda idx: self._hours[idx]) if max_sec > 0 else -1

        slot_w = cw / 24.0
        bar_w = max(4.0, slot_w * 0.62)

        font = self.font()
        font.setPointSizeF(8.0)

        self._bar_rects = []
        for hr in range(24):
            sec = self._hours[hr]
            cx = pad_l + slot_w * hr + slot_w / 2.0
            bx = cx - bar_w / 2.0
            ratio = (sec / max_sec) if max_sec > 0 else 0.0
            bh = max(4.0, ch * ratio) if sec > 0 else 2.0
            by = base_y - bh
            rect = QRectF(bx, by, bar_w, bh)
            self._bar_rects.append((rect, hr, sec))

            is_peak = hr == peak_hr
            is_hover = hr == self._hover_hr

            if sec <= 0:
                painter.setBrush(QBrush(QColor("#1e293b")))
            elif is_peak:
                painter.setBrush(QBrush(QColor(_GREEN)))
            elif is_hover:
                painter.setBrush(QBrush(QColor(_ACCENT_LIGHT)))
            else:
                painter.setBrush(QBrush(QColor(_ACCENT)))

            painter.setPen(Qt.PenStyle.NoPen)
            painter.drawRoundedRect(rect, 2.5, 2.5)

            if hr in (0, 6, 12, 18, 23):
                label_map = {0: "12a", 6: "6a", 12: "12p", 18: "6p", 23: "11p"}
                font.setBold(False)
                painter.setFont(font)
                painter.setPen(QPen(QColor(_TEXT_MUTED)))
                painter.drawText(
                    QRectF(cx - 16.0, base_y + 4.0, 32.0, 22.0),
                    Qt.AlignmentFlag.AlignCenter,
                    label_map[hr],
                )

        if peak_hr >= 0:
            px = pad_l + slot_w * peak_hr + slot_w / 2.0
            font.setBold(True)
            painter.setFont(font)
            painter.setPen(QPen(QColor(_GREEN)))
            painter.drawText(
                QRectF(max(0.0, px - 36.0), 2.0, 72.0, 16.0),
                Qt.AlignmentFlag.AlignCenter,
                format_duration_compact(self._hours[peak_hr]),
            )

        painter.end()


class _TitleBreakdownRow(QWidget):
    """Single window-title row with duration bar, session count, and percentage."""

    def __init__(self, item: WindowTitleSummary, total_app_secs: int, max_title_secs: int, parent=None) -> None:
        super().__init__(parent)
        self.setToolTip(item.title)

        lo = QVBoxLayout(self)
        lo.setContentsMargins(0, 6, 0, 6)
        lo.setSpacing(5)

        top = QHBoxLayout()
        top.setSpacing(10)

        title_lbl = QLabel(item.title)
        title_lbl.setSizePolicy(QSizePolicy.Policy.Ignored, QSizePolicy.Policy.Preferred)
        title_lbl.setStyleSheet(
            f"color: {_TEXT_PRIMARY}; font-size: 12px; font-weight: 500; "
            f"background: transparent; border: none;"
        )
        # Elide cleanly when dialog narrows
        fm = title_lbl.fontMetrics()
        title_lbl.setText(fm.elidedText(item.title, Qt.TextElideMode.ElideMiddle, 420))
        top.addWidget(title_lbl, 1)

        pct = int((item.duration_seconds / max(total_app_secs, 1)) * 100)
        sess_word = "session" if item.session_count == 1 else "sessions"
        meta_lbl = QLabel(f"{item.session_count} {sess_word} · {pct}%")
        meta_lbl.setStyleSheet(
            f"color: {_TEXT_MUTED}; font-size: 11px; background: transparent; border: none;"
        )
        top.addWidget(meta_lbl)

        dur_lbl = QLabel(format_duration_compact(item.duration_seconds))
        dur_lbl.setMinimumWidth(56)
        dur_lbl.setAlignment(Qt.AlignmentFlag.AlignRight | Qt.AlignmentFlag.AlignVCenter)
        dur_lbl.setStyleSheet(
            f"color: {_TEXT_SECONDARY}; font-size: 12px; font-weight: 600; "
            f"background: transparent; border: none;"
        )
        top.addWidget(dur_lbl)
        lo.addLayout(top)

        ratio = max(0.03, min(1.0, item.duration_seconds / max(max_title_secs, 1)))
        bar = QFrame()
        bar.setFixedHeight(3)
        bar.setStyleSheet(
            f"background: qlineargradient(x1:0, y1:0, x2:1, y2:0, "
            f"stop:0 {_ACCENT}, stop:{ratio:.3f} {_ACCENT_LIGHT}, stop:{min(1.0, ratio + 0.005):.3f} {_CARD_BORDER}, stop:1 {_CARD_BORDER}); "
            f"border-radius: 1px; border: none;"
        )
        lo.addWidget(bar)


class AppDeepDiveDialog(QDialog):
    """Deep-dive analytics modal for a single application."""

    app_settings_changed = Signal()

    _RANGE_OPTIONS = [("Today", 1), ("7 Days", 7), ("30 Days", 30)]

    def __init__(
        self,
        repository: DashboardRepository,
        app_name: str,
        initial_days: int = 7,
        parent: QWidget | None = None,
    ) -> None:
        super().__init__(parent)
        self._repository = repository
        self._app_name = app_name
        self._days = initial_days if initial_days in (1, 7, 30) else 7
        self._data: AppDeepDiveData | None = None
        self._is_alive = True

        self.setWindowTitle(f"{app_name} — App Insights")
        self.resize(740, 680)
        self.setMinimumSize(620, 540)
        self.setStyleSheet(f"QDialog {{ background: {_BG}; color: {_TEXT_PRIMARY}; }}")

        self._build_ui()
        self._reload_data()

    def _build_ui(self) -> None:
        root = QVBoxLayout(self)
        root.setContentsMargins(20, 18, 20, 18)
        root.setSpacing(14)

        # ── Header ──────────────────────────────────────────────────────────
        hdr = QHBoxLayout()
        hdr.setSpacing(12)

        self._icon_lbl = QLabel()
        self._icon_lbl.setFixedSize(42, 42)
        self._icon_lbl.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self._icon_lbl.setStyleSheet(
            f"background: {_CARD_LIGHTER}; border: 1px solid {_CARD_BORDER}; border-radius: 10px;"
        )
        hdr.addWidget(self._icon_lbl)

        title_col = QVBoxLayout()
        title_col.setSpacing(3)

        name_row = QHBoxLayout()
        name_row.setSpacing(8)
        self._title_lbl = QLabel(self._app_name)
        self._title_lbl.setStyleSheet(
            f"color: {_TEXT_PRIMARY}; font-size: 19px; font-weight: 700; background: transparent; border: none;"
        )
        name_row.addWidget(self._title_lbl)

        self._cat_badge = QLabel("")
        self._cat_badge.setStyleSheet(
            f"color: {_ACCENT}; background: {_rgba(_ACCENT, 0.12)}; "
            f"border: 1px solid {_rgba(_ACCENT, 0.28)}; border-radius: 7px; "
            f"padding: 2px 8px; font-size: 10px; font-weight: 700;"
        )
        name_row.addWidget(self._cat_badge)

        self._excluded_badge = QLabel("EXCLUDED")
        self._excluded_badge.setStyleSheet(
            f"color: {_ORANGE}; background: rgba(245, 158, 11, 0.12); "
            f"border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 7px; "
            f"padding: 2px 8px; font-size: 10px; font-weight: 700;"
        )
        self._excluded_badge.setVisible(False)
        name_row.addWidget(self._excluded_badge)
        name_row.addStretch(1)
        title_col.addLayout(name_row)

        self._subtitle_lbl = QLabel("Loading application activity...")
        self._subtitle_lbl.setStyleSheet(
            f"color: {_TEXT_SECONDARY}; font-size: 12px; background: transparent; border: none;"
        )
        title_col.addWidget(self._subtitle_lbl)
        hdr.addLayout(title_col, 1)

        # Range pills
        self._range_btns: list[_RangeChip] = []
        for label, d in self._RANGE_OPTIONS:
            btn = _RangeChip(label, d, self._on_range_changed)
            btn.set_active(d == self._days)
            self._range_btns.append(btn)
            hdr.addWidget(btn)

        root.addLayout(hdr)

        # ── Quick Controls Bar (Category Override + Quick Exclude) ──────────
        ctrl_card = _ModalCard()
        ctrl_lo = QHBoxLayout(ctrl_card)
        ctrl_lo.setContentsMargins(14, 10, 14, 10)
        ctrl_lo.setSpacing(12)

        cat_lbl = QLabel("Category:")
        cat_lbl.setStyleSheet(
            f"color: {_TEXT_SECONDARY}; font-size: 12px; font-weight: 600; background: transparent; border: none;"
        )
        ctrl_lo.addWidget(cat_lbl)

        self._cat_combo = QComboBox()
        self._cat_combo.setMinimumWidth(185)
        self._cat_combo.setCursor(Qt.CursorShape.PointingHandCursor)
        self._cat_combo.setStyleSheet(f"""
            QComboBox {{
                background: {_CARD_LIGHTER};
                color: {_TEXT_PRIMARY};
                border: 1px solid {_CARD_BORDER};
                border-radius: 7px;
                padding: 5px 10px;
                font-size: 12px;
                font-weight: 600;
            }}
            QComboBox:hover {{ border-color: {_ACCENT}; }}
            QComboBox::drop-down {{ border: none; width: 22px; }}
            QComboBox QAbstractItemView {{
                background: {_CARD};
                color: {_TEXT_PRIMARY};
                border: 1px solid {_CARD_BORDER};
                selection-background-color: {_ACCENT_SOFT};
            }}
        """)
        default_cat = _get_default_app_category(self._app_name)
        self._cat_combo.addItem(f"Auto ({default_cat})", "auto")
        for cat in APP_CATEGORIES:
            self._cat_combo.addItem(cat, cat)
        self._cat_combo.currentIndexChanged.connect(self._on_category_selected)
        ctrl_lo.addWidget(self._cat_combo)

        ctrl_lo.addStretch(1)

        self._exclude_btn = QPushButton("Exclude from Tracking")
        self._exclude_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self._exclude_btn.clicked.connect(self._on_toggle_exclude)
        ctrl_lo.addWidget(self._exclude_btn)

        root.addWidget(ctrl_card)

        # ── Metrics Strip ───────────────────────────────────────────────────
        metrics_row = QHBoxLayout()
        metrics_row.setSpacing(10)

        self._m_total = _MetricTile("Total Time")
        self._m_sessions = _MetricTile("Sessions")
        self._m_avg = _MetricTile("Avg Session")
        self._m_longest = _MetricTile("Longest Session")
        self._m_peak = _MetricTile("Peak Hour")

        for tile in (self._m_total, self._m_sessions, self._m_avg, self._m_longest, self._m_peak):
            metrics_row.addWidget(tile, 1)

        root.addLayout(metrics_row)

        # ── Charts Row (7-Day Trend + Peak Hours) ───────────────────────────
        charts_row = QHBoxLayout()
        charts_row.setSpacing(12)

        trend_card = _ModalCard()
        t_lo = QVBoxLayout(trend_card)
        t_lo.setContentsMargins(14, 12, 14, 10)
        t_lo.setSpacing(4)
        t_hdr = QLabel("7-DAY TREND")
        t_hdr.setStyleSheet(
            f"color: {_TEXT_MUTED}; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; "
            f"background: transparent; border: none;"
        )
        t_lo.addWidget(t_hdr)
        self._trend_chart = _SevenDayTrendChart()
        t_lo.addWidget(self._trend_chart)
        charts_row.addWidget(trend_card, 1)

        peak_card = _ModalCard()
        p_lo = QVBoxLayout(peak_card)
        p_lo.setContentsMargins(14, 12, 14, 10)
        p_lo.setSpacing(4)
        p_hdr = QLabel("PEAK HOURS")
        p_hdr.setStyleSheet(
            f"color: {_TEXT_MUTED}; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; "
            f"background: transparent; border: none;"
        )
        p_lo.addWidget(p_hdr)
        self._peak_chart = _PeakHoursChart()
        p_lo.addWidget(self._peak_chart)
        charts_row.addWidget(peak_card, 1)

        root.addLayout(charts_row)

        # ── Window-Title Breakdown Card (Scrollable) ────────────────────────
        titles_card = _ModalCard()
        tc_lo = QVBoxLayout(titles_card)
        tc_lo.setContentsMargins(16, 14, 16, 14)
        tc_lo.setSpacing(8)

        titles_hdr_row = QHBoxLayout()
        titles_hdr = QLabel("WINDOW-TITLE BREAKDOWN")
        titles_hdr.setStyleSheet(
            f"color: {_TEXT_MUTED}; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; "
            f"background: transparent; border: none;"
        )
        titles_hdr_row.addWidget(titles_hdr)
        titles_hdr_row.addStretch(1)

        self._titles_count_lbl = QLabel("")
        self._titles_count_lbl.setStyleSheet(
            f"color: {_TEXT_MUTED}; font-size: 11px; background: transparent; border: none;"
        )
        titles_hdr_row.addWidget(self._titles_count_lbl)
        tc_lo.addLayout(titles_hdr_row)

        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setFrameShape(QFrame.Shape.NoFrame)
        scroll.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        scroll.setStyleSheet(
            f"QScrollArea {{ background: transparent; border: none; }}"
            f"QScrollBar:vertical {{ background: {_CARD}; width: 5px; }}"
            f"QScrollBar::handle:vertical {{ background: {_CARD_BORDER}; border-radius: 2px; min-height: 24px; }}"
            f"QScrollBar::add-line:vertical, QScrollBar::sub-line:vertical {{ height: 0; }}"
        )

        self._titles_container = QWidget()
        self._titles_container.setStyleSheet("background: transparent;")
        self._titles_list_lo = QVBoxLayout(self._titles_container)
        self._titles_list_lo.setContentsMargins(0, 0, 6, 0)
        self._titles_list_lo.setSpacing(2)
        scroll.setWidget(self._titles_container)
        tc_lo.addWidget(scroll, 1)

        root.addWidget(titles_card, 1)

        # Load icon asynchronously
        def _on_icon(pm: QPixmap | None) -> None:
            if not self._is_alive or not pm or pm.isNull():
                return
            try:
                self._icon_lbl.setPixmap(pm)
            except RuntimeError:
                pass

        pm = get_app_icon(self._app_name, 34, on_loaded=_on_icon)
        if pm and not pm.isNull():
            self._icon_lbl.setPixmap(pm)
        else:
            self._icon_lbl.setText("●")

    def closeEvent(self, event) -> None:
        self._is_alive = False
        super().closeEvent(event)

    def _reload_data(self) -> None:
        data = self._repository.load_app_deep_dive(self._app_name, days=self._days)
        self._data = data
        if data is None:
            self._subtitle_lbl.setText("No recorded sessions found.")
            return

        range_text = "Today" if self._days == 1 else f"Last {self._days} Days"
        self._subtitle_lbl.setText(
            f"{range_text} · {format_duration_compact(data.total_duration_seconds)} tracked"
        )
        self._cat_badge.setText(data.category.upper())
        self._excluded_badge.setVisible(data.is_excluded)

        # Sync category dropdown without re-triggering signal
        self._cat_combo.blockSignals(True)
        target_val = data.category_override if data.category_override in APP_CATEGORIES else "auto"
        idx = self._cat_combo.findData(target_val)
        if idx >= 0:
            self._cat_combo.setCurrentIndex(idx)
        self._cat_combo.blockSignals(False)

        self._update_exclude_button(data.is_excluded)

        # Metrics
        self._m_total.set_value(
            format_duration_compact(data.total_duration_seconds),
            range_text,
        )
        self._m_sessions.set_value(str(data.session_count), "completed & active")
        self._m_avg.set_value(format_duration_compact(data.avg_session_seconds), "per session")
        self._m_longest.set_value(format_duration_compact(data.longest_session_seconds), "single stretch")
        self._m_peak.set_value(
            _format_hour_range(data.peak_hour),
            f"{format_duration_compact(data.peak_hour_seconds)} total" if data.peak_hour is not None else "No activity",
        )

        # Charts
        self._trend_chart.set_data(data.daily_trend)
        self._peak_chart.set_data(data.hourly_activity)

        # Window titles list
        while self._titles_list_lo.count():
            item = self._titles_list_lo.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        titles = data.top_titles[:30]
        if not titles:
            self._titles_count_lbl.setText("")
            empty = QLabel("No window titles recorded in this range.")
            empty.setAlignment(Qt.AlignmentFlag.AlignCenter)
            empty.setStyleSheet(
                f"color: {_TEXT_MUTED}; font-size: 12px; padding: 24px 0; background: transparent; border: none;"
            )
            self._titles_list_lo.addWidget(empty)
        else:
            total_t = len(data.top_titles)
            shown_txt = f"Top {len(titles)} of {total_t}" if total_t > len(titles) else f"{total_t} title{'s' if total_t != 1 else ''}"
            self._titles_count_lbl.setText(shown_txt)
            max_title_secs = titles[0].duration_seconds
            for t_item in titles:
                row = _TitleBreakdownRow(t_item, data.total_duration_seconds, max_title_secs)
                self._titles_list_lo.addWidget(row)
        self._titles_list_lo.addStretch(1)

    def _update_exclude_button(self, is_excluded: bool) -> None:
        if is_excluded:
            self._exclude_btn.setText("✓ Restore Tracking")
            self._exclude_btn.setStyleSheet(
                f"QPushButton {{ background: rgba(52, 211, 153, 0.12); color: {_GREEN}; "
                f"border: 1px solid rgba(52, 211, 153, 0.35); border-radius: 7px; "
                f"padding: 6px 12px; font-size: 12px; font-weight: 600; }}"
                f"QPushButton:hover {{ background: rgba(52, 211, 153, 0.22); }}"
            )
        else:
            self._exclude_btn.setText("Exclude from Tracking")
            self._exclude_btn.setStyleSheet(
                f"QPushButton {{ background: transparent; color: {_RED}; "
                f"border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 7px; "
                f"padding: 6px 12px; font-size: 12px; font-weight: 600; }}"
                f"QPushButton:hover {{ background: rgba(239, 68, 68, 0.15); border-color: {_RED}; }}"
            )

    def _on_range_changed(self, days: int) -> None:
        if self._days == days:
            return
        self._days = days
        for btn in self._range_btns:
            btn.set_active(btn._days == days)
        self._reload_data()

    def _on_category_selected(self, index: int) -> None:
        val = self._cat_combo.itemData(index)
        override = None if val == "auto" else str(val)
        settings_manager.set_app_category_override(self._app_name, override)
        self._repository.invalidate_cache()
        self._reload_data()
        self.app_settings_changed.emit()

    def _on_toggle_exclude(self) -> None:
        currently_excluded = settings_manager.is_application_excluded(self._app_name)
        if not currently_excluded:
            reply = QMessageBox.question(
                self,
                "Exclude Application",
                f"Exclude '{self._app_name}' from tracking?\n\n"
                "Future activity in this app will be ignored and its stats will be hidden across Trackora.",
                QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.No,
                QMessageBox.StandardButton.No,
            )
            if reply != QMessageBox.StandardButton.Yes:
                return
            settings_manager.add_excluded_application(self._app_name)
        else:
            settings_manager.remove_excluded_application(self._app_name)

        self._repository.invalidate_cache()
        self._reload_data()
        self.app_settings_changed.emit()
