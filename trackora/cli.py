"""CLI: run the Trackora SQLite session tracking backend."""

from __future__ import annotations

import argparse
import signal
import sys
from pathlib import Path
from types import FrameType

from trackora.services import run_tracking_service
from trackora.utils.lock import TrackoraAlreadyRunningError
from trackora.utils.paths import default_database_path, default_state_path
from trackora.utils.settings import settings_manager
from trackora.window_state import get_default_provider


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="trackora",
        description=(
            "Trackora backend: read the Shell extension JSON state and persist "
            "app sessions into SQLite."
        ),
    )
    parser.add_argument(
        "--interval",
        type=float,
        default=None,
        help="Seconds between reads (default: configured setting or 3).",
    )
    parser.add_argument(
        "--timeout",
        type=float,
        default=10.0,
        help="Timeout in seconds to detect idle/stale sessions (default: 10).",
    )
    parser.add_argument(
        "--state-file",
        type=Path,
        default=None,
        help="Path to current_window.json (default: XDG data dir / trackora / …).",
    )
    parser.add_argument(
        "--database",
        type=Path,
        default=None,
        help="Path to trackora.db (default: XDG data dir / trackora / …).",
    )
    args = parser.parse_args(argv)

    follow_settings_interval = args.interval is None
    if args.interval is None:
        settings_manager.load(force=True)
        cfg_val = settings_manager.get("tracking_interval_seconds")
        try:
            interval_sec = float(cfg_val) if cfg_val is not None else 3.0
        except (TypeError, ValueError):
            interval_sec = 3.0
        if interval_sec <= 0:
            interval_sec = 3.0
    else:
        interval_sec = float(args.interval)

    if interval_sec <= 0:
        print("interval must be positive", file=sys.stderr)
        return 2

    if args.timeout <= 0:
        print("timeout must be positive", file=sys.stderr)
        return 2

    explicit_state_path = args.state_file.expanduser() if args.state_file is not None else None
    state_path: Path = explicit_state_path or default_state_path()

    database_path: Path | None = args.database
    if database_path is None:
        database_path = default_database_path()
    else:
        database_path = database_path.expanduser()

    stop: list[bool] = [False]

    def _handle_termination(_signum: int, _frame: FrameType | None) -> None:
        stop[0] = True

    signal.signal(signal.SIGINT, _handle_termination)
    signal.signal(signal.SIGTERM, _handle_termination)

    provider = get_default_provider(explicit_state_path)

    try:
        run_tracking_service(
            interval_sec=interval_sec,
            state_path=state_path,
            database_path=database_path,
            stop_flag=stop,
            timeout_sec=float(args.timeout),
            provider=provider,
            follow_settings_interval=follow_settings_interval,
        )
    except TrackoraAlreadyRunningError as exc:
        print(f"[Trackora] {exc}", file=sys.stderr)
        return 3
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
