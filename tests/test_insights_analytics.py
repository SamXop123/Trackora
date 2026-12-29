from __future__ import annotations

import gc
import sqlite3
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

from trackora.database.dashboard import DashboardRepository
from trackora.database.sqlite import SQLiteSessionStore
from trackora.utils.time import to_storage_timestamp


def _fixed_local_and_utc_noon() -> tuple[datetime, datetime]:
    """Return a fixed local-timezone midday datetime and its UTC equivalent."""
    local_noon = datetime.now().astimezone().replace(hour=15, minute=0, second=0, microsecond=0)
    return local_noon, local_noon.astimezone(timezone.utc)


class InsightsAnalyticsTest(unittest.TestCase):
    def setUp(self) -> None:
        self._tmpdir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self._db_path = Path(self._tmpdir.name) / "trackora.db"
        store = SQLiteSessionStore(self._db_path)
        store.initialize()
        store.close()

    def tearDown(self) -> None:
        gc.collect()
        self._tmpdir.cleanup()

    def _insert_session(
        self,
        app_name: str,
        window_title: str,
        start_local: datetime,
        end_local: datetime | None,
        *,
        duration_seconds: int | None = None,
    ) -> None:
        start_sql = to_storage_timestamp(start_local)
        end_sql = to_storage_timestamp(end_local) if end_local is not None else None
        if duration_seconds is None and end_local is not None:
            duration_seconds = max(int((end_local - start_local).total_seconds()), 0)
        hb_sql = end_sql or start_sql
        conn = sqlite3.connect(self._db_path)
        try:
            with conn:
                conn.execute(
                    """
                    INSERT INTO app_sessions (
                        app_name, window_title, start_time, end_time,
                        duration_seconds, last_heartbeat_time
                    ) VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (app_name, window_title, start_sql, end_sql, duration_seconds, hb_sql),
                )
        finally:
            conn.close()

    def test_same_app_overlapping_sessions_merge_without_double_counting(self) -> None:
        now_local, fixed_utc = _fixed_local_and_utc_noon()
        h10 = now_local.replace(hour=10, minute=0, second=0, microsecond=0)
        self._insert_session("code", "main.py", h10, h10 + timedelta(minutes=45))
        self._insert_session("code", "utils.py", h10 + timedelta(minutes=15), h10 + timedelta(minutes=60))

        with patch("trackora.database.dashboard.now_utc", return_value=fixed_utc):
            repo = DashboardRepository(self._db_path)
            snapshot = repo.load_snapshot()
            reports = repo.load_reports_data(days=1)
            insights = repo.load_insights_data()

        self.assertIsNotNone(insights)
        assert insights is not None
        self.assertIsNotNone(reports)
        assert reports is not None

        self.assertEqual(insights.hourly_activity[10], 3600)
        self.assertLessEqual(max(insights.hourly_activity), 3600)
        self.assertEqual(insights.peak_hour_start, 10)
        self.assertEqual(insights.peak_hour_duration, 3600)
        self.assertEqual(insights.most_used_app_name, "VS Code")
        self.assertEqual(insights.most_used_app_duration, 3600)
        self.assertEqual(insights.most_used_app_percentage, 100)
        self.assertEqual(insights.total_active_hours, 1.0)
        self.assertEqual(insights.longest_session_duration, 3600)
        self.assertEqual(insights.longest_focus_period_seconds, 3600)
        self.assertEqual(insights.avg_session_length_seconds, 3600)

        self.assertEqual(snapshot.total_today_seconds, 3600)
        self.assertEqual(snapshot.hourly_values[10], 1.0)
        self.assertEqual(reports.total_screen_time_seconds, 3600)
        self.assertEqual(reports.app_usage[0].duration_seconds, 3600)

    def test_different_app_overlapping_sessions_cap_hourly_and_match_snapshot(self) -> None:
        now_local, fixed_utc = _fixed_local_and_utc_noon()
        h10 = now_local.replace(hour=10, minute=0, second=0, microsecond=0)

        self._insert_session("code", "dashboard.py", h10, h10 + timedelta(minutes=45))
        self._insert_session("google-chrome", "Docs", h10 + timedelta(minutes=15), h10 + timedelta(minutes=60))

        with patch("trackora.database.dashboard.now_utc", return_value=fixed_utc):
            repo = DashboardRepository(self._db_path)
            snapshot = repo.load_snapshot()
            reports = repo.load_reports_data(days=1)
            insights = repo.load_insights_data()

        self.assertIsNotNone(insights)
        assert insights is not None
        self.assertIsNotNone(reports)
        assert reports is not None

        self.assertEqual(insights.hourly_activity[10], 3600)
        self.assertEqual(snapshot.total_today_seconds, 3600)
        self.assertEqual(reports.total_screen_time_seconds, 3600)
        self.assertEqual(insights.total_active_hours, round(snapshot.total_today_seconds / 3600.0, 1))
        self.assertEqual(insights.most_used_app_duration, 2700)
        self.assertEqual(insights.most_used_app_percentage, 75)
        self.assertEqual(
            {item.app_name: item.duration_seconds for item in insights.usage_distribution},
            {"VS Code": 2700, "Chrome": 2700},
        )
        self.assertEqual(
            {item.app_name: item.duration_seconds for item in snapshot.all_apps},
            {"VS Code": 2700, "Chrome": 2700},
        )
        self.assertEqual(insights.total_sessions_today, 2)
        self.assertEqual(insights.switches_today, 1)
        self.assertLessEqual(sum(pct for _, _, pct in insights.category_breakdown), 100)

    def test_cross_hour_subsecond_chunks_do_not_drop_elapsed_seconds(self) -> None:
        now_local, fixed_utc = _fixed_local_and_utc_noon()
        h11 = now_local.replace(hour=11, minute=0, second=0, microsecond=0)

        self._insert_session(
            "code",
            "part1",
            h11 + timedelta(minutes=30),
            h11 + timedelta(minutes=30, microseconds=500_000),
            duration_seconds=0,
        )
        self._insert_session(
            "code",
            "boundary",
            h11 + timedelta(minutes=59, seconds=59, microseconds=100_000),
            h11 + timedelta(hours=1, seconds=0, microseconds=900_000),
            duration_seconds=1,
        )
        self._insert_session(
            "code",
            "part2",
            h11 + timedelta(hours=1, minutes=30),
            h11 + timedelta(hours=1, minutes=30, microseconds=500_000),
            duration_seconds=0,
        )

        with patch("trackora.database.dashboard.now_utc", return_value=fixed_utc):
            repo = DashboardRepository(self._db_path)
            insights = repo.load_insights_data()
            snapshot = repo.load_snapshot()

        self.assertIsNotNone(insights)
        assert insights is not None
        self.assertEqual(insights.hourly_activity[11], 1)
        self.assertEqual(insights.hourly_activity[12], 1)
        self.assertEqual(snapshot.total_today_seconds, 2)
        self.assertEqual(insights.most_used_app_duration, 2)

    def test_pure_subsecond_sessions_accumulate_when_reaching_one_second(self) -> None:
        now_local, fixed_utc = _fixed_local_and_utc_noon()
        h14 = now_local.replace(hour=14, minute=0, second=0, microsecond=0)

        for offset_sec in (0, 2, 4):
            start = h14 + timedelta(seconds=offset_sec)
            self._insert_session(
                "code",
                f"quick-{offset_sec}",
                start,
                start + timedelta(microseconds=400_000),
                duration_seconds=0,
            )

        with patch("trackora.database.dashboard.now_utc", return_value=fixed_utc):
            repo = DashboardRepository(self._db_path)
            insights = repo.load_insights_data()
            snapshot = repo.load_snapshot()

        self.assertIsNotNone(insights)
        assert insights is not None
        self.assertEqual(snapshot.total_today_seconds, 1)
        self.assertEqual(insights.hourly_activity[14], 1)
        self.assertEqual(insights.most_used_app_name, "VS Code")
        self.assertEqual(insights.most_used_app_duration, 1)
        self.assertEqual(insights.longest_session_duration, 1)
        self.assertEqual(insights.avg_session_length_seconds, 1)

    def test_yesterday_switch_count_and_consecutive_grouping_preserved(self) -> None:
        now_local, fixed_utc = _fixed_local_and_utc_noon()
        yesterday_h10 = (now_local - timedelta(days=1)).replace(hour=10, minute=0, second=0, microsecond=0)
        today_h9 = now_local.replace(hour=9, minute=0, second=0, microsecond=0)

        # Yesterday: Code -> Chrome -> Firefox (2 switches)
        self._insert_session("code", "a.py", yesterday_h10, yesterday_h10 + timedelta(minutes=10))
        self._insert_session("google-chrome", "Tab", yesterday_h10 + timedelta(minutes=10), yesterday_h10 + timedelta(minutes=20))
        self._insert_session("firefox", "Docs", yesterday_h10 + timedelta(minutes=20), yesterday_h10 + timedelta(minutes=30))

        # Today: two consecutive Code sessions (merge into 1) + Chrome + open Code session (3 sessions -> 2 switches)
        self._insert_session("code", "1.py", today_h9, today_h9 + timedelta(minutes=10))
        self._insert_session("code", "2.py", today_h9 + timedelta(seconds=620), today_h9 + timedelta(minutes=20))
        self._insert_session("google-chrome", "GH", today_h9 + timedelta(minutes=20), today_h9 + timedelta(minutes=40))
        self._insert_session("code", "3.py", now_local - timedelta(minutes=5), None)

        with patch("trackora.database.dashboard.now_utc", return_value=fixed_utc):
            repo = DashboardRepository(self._db_path)
            insights = repo.load_insights_data()

        self.assertIsNotNone(insights)
        assert insights is not None
        self.assertEqual(insights.total_sessions_today, 3)
        self.assertEqual(insights.switches_today, 2)
        self.assertEqual(insights.switches_yesterday, 2)


if __name__ == "__main__":
    unittest.main()
