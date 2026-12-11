from __future__ import annotations

from datetime import datetime, timedelta, timezone
import unittest

from trackora.models.dashboard import TimelineSession
from trackora.utils.grouping import _merge_group, merge_consecutive_sessions

_BASE = datetime(2026, 12, 9, 10, 0, 0, tzinfo=timezone.utc)


def _session(
    app_name: str,
    start_min: int,
    end_min: int,
    duration_seconds: int | None = None,
    title: str = "Window",
) -> TimelineSession:
    start = _BASE + timedelta(minutes=start_min)
    end = _BASE + timedelta(minutes=end_min)
    dur = (end_min - start_min) * 60 if duration_seconds is None else duration_seconds
    return TimelineSession(
        app_name=app_name,
        window_title=title,
        start_time=start,
        end_time=end,
        duration_seconds=dur,
    )


class GroupingSessionsTest(unittest.TestCase):
    def test_empty_and_single_session_passthrough(self) -> None:
        self.assertEqual(merge_consecutive_sessions([]), [])

        single = _session("VS Code", 0, 10, title="main.py")
        result = merge_consecutive_sessions([single])
        self.assertEqual(result, [single])

    def test_nested_overlap_preserves_outer_end_time(self) -> None:
        outer = _session("VS Code", 0, 20, duration_seconds=1200, title="file1.py")
        inner = _session("VS Code", 5, 10, duration_seconds=300, title="file2.py")

        merged = merge_consecutive_sessions([inner, outer])

        self.assertEqual(len(merged), 1)
        self.assertEqual(merged[0].start_time, outer.start_time)
        self.assertEqual(merged[0].end_time, outer.end_time)
        self.assertEqual(merged[0].duration_seconds, 1500)
        self.assertEqual(merged[0].window_title, "")

    def test_three_session_overlap_merges_against_group_max_end(self) -> None:
        outer = _session("Chrome", 0, 30, title="Docs")
        nested = _session("Chrome", 5, 10, title="Tab")
        continuation = _session("Chrome", 29, 35, title="Search")

        merged = merge_consecutive_sessions([continuation, nested, outer])

        self.assertEqual(len(merged), 1)
        self.assertEqual(merged[0].start_time, outer.start_time)
        self.assertEqual(merged[0].end_time, continuation.end_time)
        self.assertEqual(
            merged[0].duration_seconds,
            outer.duration_seconds + nested.duration_seconds + continuation.duration_seconds,
        )

    def test_equal_start_time_ties_preserve_max_end(self) -> None:
        longer = _session("Firefox", 0, 25, title="Long")
        shorter = _session("Firefox", 0, 5, title="Short")

        merged = merge_consecutive_sessions([longer, shorter])

        self.assertEqual(len(merged), 1)
        self.assertEqual(merged[0].start_time, longer.start_time)
        self.assertEqual(merged[0].end_time, longer.end_time)
        self.assertEqual(merged[0].duration_seconds, 1800)

    def test_merge_group_handles_unsorted_inputs_directly(self) -> None:
        later_start = _session("Slack", 5, 10, title="Thread")
        earlier_start = _session("Slack", 0, 20, title="Channel")

        merged = _merge_group([later_start, earlier_start])

        self.assertEqual(merged.start_time, earlier_start.start_time)
        self.assertEqual(merged.end_time, earlier_start.end_time)
        self.assertEqual(merged.duration_seconds, 1500)
        self.assertEqual(merged.window_title, "")

    def test_merge_group_rejects_empty_group(self) -> None:
        with self.assertRaises(ValueError):
            _merge_group([])

    def test_respects_gap_threshold_app_changes_and_descending_order(self) -> None:
        s1 = _session("VS Code", 0, 10)
        s2 = _session("VS Code", 11, 15)  # 60s gap -> merges with s1
        s3 = _session("VS Code", 17, 25)  # 120s gap -> separate block
        s4 = _session("Chrome", 25, 30)   # 0s gap, different app -> separate block

        merged_asc = merge_consecutive_sessions([s4, s2, s3, s1], max_gap_seconds=60.0)
        self.assertEqual(len(merged_asc), 3)
        self.assertEqual((merged_asc[0].app_name, merged_asc[0].start_time, merged_asc[0].end_time), ("VS Code", s1.start_time, s2.end_time))
        self.assertEqual((merged_asc[1].app_name, merged_asc[1].start_time, merged_asc[1].end_time), ("VS Code", s3.start_time, s3.end_time))
        self.assertEqual((merged_asc[2].app_name, merged_asc[2].start_time, merged_asc[2].end_time), ("Chrome", s4.start_time, s4.end_time))

        merged_desc = merge_consecutive_sessions([s4, s2, s3, s1], descending=True, max_gap_seconds=60.0)
        self.assertEqual(merged_desc, list(reversed(merged_asc)))
