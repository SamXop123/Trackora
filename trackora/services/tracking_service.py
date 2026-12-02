"""Main background loop for reading window state and persisting sessions."""

from __future__ import annotations

import time
from pathlib import Path

from trackora.database import SQLiteSessionStore
from trackora.tracker import SessionTracker
from trackora.utils.lock import TrackoraAlreadyRunningError, TrackoraInstanceLock
from trackora.utils.logging import log_error, log_info, log_warning
from trackora.utils.paths import default_lock_path
from trackora.utils.settings import settings_manager
from trackora.utils.time import now_utc
from trackora.window_state import WindowStateProvider, get_default_provider


def _read_live_interval(fallback: float) -> float:
    try:
        raw = settings_manager.get("tracking_interval_seconds")
        if raw is not None:
            val = float(raw)
            if 1.0 <= val <= 60.0:
                return val
    except (TypeError, ValueError):
        pass
    return fallback


def run_tracking_service(
    *,
    interval_sec: float,
    state_path: Path | None = None,
    database_path: Path,
    stop_flag: list[bool] | None = None,
    timeout_sec: float = 10.0,
    provider: WindowStateProvider | None = None,
    follow_settings_interval: bool = False,
) -> None:
    """Continuously convert focused-window snapshots into durable sessions."""
    if interval_sec <= 0:
        raise ValueError("interval_sec must be positive")

    if provider is None:
        provider = get_default_provider(state_path)

    lock = TrackoraInstanceLock(default_lock_path())
    if not lock.acquire():
        raise TrackoraAlreadyRunningError(
            "Trackora tracker is already running. No second tracker instance was started."
        )

    store = SQLiteSessionStore(database_path)
    store.initialize()

    recovered = store.recover_open_sessions(now_utc())
    if recovered:
        noun = "session" if recovered == 1 else "sessions"
        log_warning("Detected stale session gap from previous run")
        log_info(f"Recovered {recovered} stale {noun} safely")
        log_info("Database updated")

    base_timeout_sec = float(timeout_sec)
    current_interval = float(interval_sec)
    if follow_settings_interval:
        settings_manager.load()
        current_interval = _read_live_interval(current_interval)

    effective_timeout = max(base_timeout_sec, current_interval * 2.0 + 2.0)
    tracker = SessionTracker(store, timeout_seconds=effective_timeout, settings_mgr=settings_manager)
    last_error: str | None = None
    last_backup_check = 0.0

    try:
        while stop_flag is None or not stop_flag[0]:
            settings_manager.load()

            if follow_settings_interval:
                new_interval = _read_live_interval(current_interval)
                if new_interval != current_interval:
                    current_interval = new_interval
                    tracker.timeout_seconds = max(base_timeout_sec, current_interval * 2.0 + 2.0)
                    log_info(f"Tracking interval updated to {current_interval:g}s")

            now_mono = time.monotonic()
            if (now_mono - last_backup_check) >= 60.0:
                last_backup_check = now_mono
                if settings_manager.get("auto_backup_daily"):
                    backup_path = store.maybe_run_daily_backup(max_keep=7)
                    if backup_path is not None:
                        log_info(f"Automatic daily backup saved: {backup_path.name}")

            result = provider.get_window_state()
            
            try:
                if result.state is not None:
                    tracker.process_window_state(result.state)
                else:
                    tracker.process_idle_tick()
            except Exception as exc:
                log_error(f"Tracking error: {exc}")

            if result.state is None:
                if result.error != last_error:
                    log_warning(result.error or "No valid window state available")
                last_error = result.error
            else:
                if last_error is not None:
                    log_info("Window state input recovered")
                    last_error = None

            _sleep_in_slices(
                current_interval,
                stop_flag,
                follow_settings_interval=follow_settings_interval,
            )
    finally:
        try:
            try:
                tracker.close_active_session()
            finally:
                store.close()
        finally:
            lock.release()


def _sleep_in_slices(
    interval_sec: float,
    stop_flag: list[bool] | None,
    *,
    follow_settings_interval: bool = False,
) -> None:
    """Sleep in short increments so shutdown and setting updates remain responsive."""
    elapsed = 0.0
    target = float(interval_sec)
    step = min(0.2, target)
    last_check = 0.0
    while elapsed < target and (stop_flag is None or not stop_flag[0]):
        time.sleep(step)
        elapsed += step
        if follow_settings_interval and (elapsed - last_check) >= 1.0:
            last_check = elapsed
            settings_manager.load()
            target = _read_live_interval(target)
