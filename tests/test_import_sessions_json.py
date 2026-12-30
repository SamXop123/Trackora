from __future__ import annotations

import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from typing import Any

from trackora.database.dashboard import DashboardRepository
from trackora.database.sqlite import SQLiteSessionStore


class ImportSessionsJsonTest(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp_dir = Path(self._tmp.name)
        self.db_path = self.tmp_dir / "trackora.db"
        store = SQLiteSessionStore(self.db_path)
        store.initialize()
        store.close()
        self.repo = DashboardRepository(self.db_path)

    def _write_export(self, sessions: list[Any], name: str = "export.json") -> Path:
        path = self.tmp_dir / name
        payload = {
            "format": "trackora-sessions",
            "version": 1,
            "exported_at": "2026-12-30T12:00:00Z",
            "sessions": sessions,
        }
        path.write_text(json.dumps(payload), encoding="utf-8")
        return path

    def _fetch_all_rows(self) -> list[tuple[Any, ...]]:
        conn = sqlite3.connect(self.db_path)
        try:
            return conn.execute(
                """
                SELECT app_name, window_title, start_time, end_time,
                       duration_seconds, last_heartbeat_time
                FROM app_sessions
                ORDER BY start_time, app_name
                """
            ).fetchall()
        finally:
            conn.close()

    def test_valid_session_imports_and_deduplicates_on_reimport(self) -> None:
        src = self._write_export(
            [
                {
                    "app_name": "  VS Code  ",
                    "window_title": "dashboard.py",
                    "start_time": "2026-12-30T10:00:00Z",
                    "end_time": "2026-12-30T10:30:00Z",
                    "duration_seconds": 1800,
                    "last_heartbeat_time": "2026-12-30T10:30:00Z",
                }
            ]
        )

        self.assertEqual(self.repo.import_sessions_json(src), (1, 0))
        self.assertEqual(self.repo.import_sessions_json(src), (0, 1))
        self.assertEqual(
            self._fetch_all_rows(),
            [
                (
                    "VS Code",
                    "dashboard.py",
                    "2026-12-30T10:00:00Z",
                    "2026-12-30T10:30:00Z",
                    1800,
                    "2026-12-30T10:30:00Z",
                )
            ],
        )

    def test_non_utc_timestamps_normalize_to_utc_z_and_deduplicate(self) -> None:
        src = self._write_export(
            [
                {
                    "app_name": "Firefox",
                    "window_title": "Docs",
                    "start_time": "2026-12-30T15:30:00+05:30",
                    "end_time": "2026-12-30T16:00:00+05:30",
                    "duration_seconds": 1800,
                    "last_heartbeat_time": "2026-12-30T16:00:00+05:30",
                },
                {
                    "app_name": "Firefox",
                    "window_title": "Docs duplicate",
                    "start_time": "2026-12-30T10:00:00Z",
                    "end_time": "2026-12-30T10:30:00Z",
                    "duration_seconds": 1800,
                    "last_heartbeat_time": "2026-12-30T10:30:00Z",
                },
            ]
        )

        self.assertEqual(self.repo.import_sessions_json(src), (1, 1))
        self.assertEqual(
            self._fetch_all_rows(),
            [
                (
                    "Firefox",
                    "Docs",
                    "2026-12-30T10:00:00Z",
                    "2026-12-30T10:30:00Z",
                    1800,
                    "2026-12-30T10:30:00Z",
                )
            ],
        )

    def test_derives_duration_when_none_and_allows_none_optionals(self) -> None:
        src = self._write_export(
            [
                {
                    "app_name": "Terminal",
                    "window_title": None,
                    "start_time": "2026-12-30T08:00:00Z",
                    "end_time": "2026-12-30T08:05:30Z",
                    "duration_seconds": None,
                    "last_heartbeat_time": None,
                }
            ]
        )

        self.assertEqual(self.repo.import_sessions_json(src), (1, 0))
        self.assertEqual(
            self._fetch_all_rows(),
            [
                (
                    "Terminal",
                    None,
                    "2026-12-30T08:00:00Z",
                    "2026-12-30T08:05:30Z",
                    330,
                    None,
                )
            ],
        )

    def test_skips_malformed_inverted_boolean_whitespace_and_non_scalar_rows(self) -> None:
        src = self._write_export(
            [
                "not-a-dict",
                {
                    "app_name": "   ",
                    "start_time": "2026-12-30T09:00:00Z",
                    "end_time": "2026-12-30T09:10:00Z",
                },
                {
                    "app_name": "BadStart",
                    "start_time": "not-a-timestamp",
                    "end_time": "2026-12-30T09:10:00Z",
                },
                {
                    "app_name": "EmptyEnd",
                    "start_time": "2026-12-30T09:00:00Z",
                    "end_time": "",
                },
                {
                    "app_name": "OpenSession",
                    "start_time": "2026-12-30T09:00:00Z",
                    "end_time": None,
                },
                {
                    "app_name": "Inverted",
                    "start_time": "2026-12-30T10:00:00Z",
                    "end_time": "2026-12-30T09:00:00Z",
                },
                {
                    "app_name": "ZeroLength",
                    "start_time": "2026-12-30T10:00:00Z",
                    "end_time": "2026-12-30T10:00:00Z",
                },
                {
                    "app_name": "BoolDurationTrue",
                    "start_time": "2026-12-30T10:00:00Z",
                    "end_time": "2026-12-30T10:05:00Z",
                    "duration_seconds": True,
                },
                {
                    "app_name": "BoolDurationFalse",
                    "start_time": "2026-12-30T10:00:00Z",
                    "end_time": "2026-12-30T10:05:00Z",
                    "duration_seconds": False,
                },
                {
                    "app_name": "NegativeDuration",
                    "start_time": "2026-12-30T10:00:00Z",
                    "end_time": "2026-12-30T10:05:00Z",
                    "duration_seconds": -1,
                },
                {
                    "app_name": "FloatDuration",
                    "start_time": "2026-12-30T10:00:00Z",
                    "end_time": "2026-12-30T10:05:00Z",
                    "duration_seconds": 12.5,
                },
                {
                    "app_name": "NonScalarTitle",
                    "window_title": ["list"],
                    "start_time": "2026-12-30T10:00:00Z",
                    "end_time": "2026-12-30T10:05:00Z",
                },
                {
                    "app_name": "IntTitle",
                    "window_title": 123,
                    "start_time": "2026-12-30T10:00:00Z",
                    "end_time": "2026-12-30T10:05:00Z",
                },
                {
                    "app_name": "NonScalarHeartbeat",
                    "last_heartbeat_time": {"nested": "dict"},
                    "start_time": "2026-12-30T10:00:00Z",
                    "end_time": "2026-12-30T10:05:00Z",
                },
                {
                    "app_name": "InvalidHeartbeat",
                    "last_heartbeat_time": "invalid-date",
                    "start_time": "2026-12-30T10:00:00Z",
                    "end_time": "2026-12-30T10:05:00Z",
                },
                {
                    "app_name": "ValidSurvivor",
                    "window_title": "ok",
                    "start_time": "2026-12-30T11:00:00Z",
                    "end_time": "2026-12-30T11:10:00Z",
                    "duration_seconds": 600,
                    "last_heartbeat_time": "2026-12-30T11:10:00Z",
                },
            ]
        )

        self.assertEqual(self.repo.import_sessions_json(src), (1, 15))
        self.assertEqual(
            self._fetch_all_rows(),
            [
                (
                    "ValidSurvivor",
                    "ok",
                    "2026-12-30T11:00:00Z",
                    "2026-12-30T11:10:00Z",
                    600,
                    "2026-12-30T11:10:00Z",
                )
            ],
        )

    def test_inverted_non_utc_range_is_skipped(self) -> None:
        # 15:30+05:30 == 10:00Z, which is AFTER 09:30Z even though "15:30" vs "09:30"
        # This specifically tests instant comparison rather than string comparison.
        src = self._write_export(
            [
                {
                    "app_name": "TimezoneTrap",
                    "start_time": "2026-12-30T15:30:00+05:30",
                    "end_time": "2026-12-30T09:30:00Z",
                }
            ]
        )

        self.assertEqual(self.repo.import_sessions_json(src), (0, 1))
        self.assertEqual(self._fetch_all_rows(), [])

    def test_roundtrip_export_and_import_preserves_valid_rows(self) -> None:
        conn = sqlite3.connect(self.db_path)
        try:
            with conn:
                conn.execute(
                    """
                    INSERT INTO app_sessions
                        (app_name, window_title, start_time, end_time,
                         duration_seconds, last_heartbeat_time)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        "Obsidian",
                        "Notes",
                        "2026-12-29T14:00:00Z",
                        "2026-12-29T14:45:00Z",
                        2700,
                        "2026-12-29T14:45:00Z",
                    ),
                )
        finally:
            conn.close()

        export_path = self.tmp_dir / "roundtrip.json"
        self.assertEqual(self.repo.export_sessions_json(export_path), 1)

        target_db = self.tmp_dir / "target.db"
        target_store = SQLiteSessionStore(target_db)
        target_store.initialize()
        target_store.close()
        target_repo = DashboardRepository(target_db)

        self.assertEqual(target_repo.import_sessions_json(export_path), (1, 0))
        self.assertEqual(target_repo.import_sessions_json(export_path), (0, 1))


if __name__ == "__main__":
    unittest.main()
