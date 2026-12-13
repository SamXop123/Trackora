"""Consistent console logging for the Trackora backend and GUI."""

from __future__ import annotations

import sys

_debug_enabled: bool = False


def set_debug_enabled(enabled: bool) -> None:
    """Enable or disable debug log output."""
    global _debug_enabled
    _debug_enabled = bool(enabled)


def is_debug_enabled() -> bool:
    """Return whether debug logging is currently enabled."""
    return _debug_enabled


def log_info(message: str) -> None:
    print(f"[Trackora] {message}", flush=True)


def log_debug(message: str) -> None:
    """Print a debug message when debug logging is enabled."""
    if _debug_enabled:
        print(f"[Trackora] [DEBUG] {message}", flush=True)


def log_warning(message: str) -> None:
    print(f"[Trackora] Warning: {message}", file=sys.stderr, flush=True)


def log_error(message: str) -> None:
    print(f"[Trackora] Error: {message}", file=sys.stderr, flush=True)
