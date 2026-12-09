"""Utility for grouping consecutive application sessions."""

from __future__ import annotations
from trackora.models.dashboard import TimelineSession

def merge_consecutive_sessions(
    sessions: list[TimelineSession],
    descending: bool = False,
    max_gap_seconds: float = 60.0,
) -> list[TimelineSession]:
    """
    Merge chronologically consecutive sessions belonging to the same application.
    Consecutive sessions are combined into a single logical session:
    - Summed duration
    - Earliest start_time as start
    - Latest end_time as end
    - Empty/cleared window title (since multiple window titles are merged)

    If a time gap between adjacent sessions exceeds `max_gap_seconds` (e.g. idle gap,
    computer lock, or excluded application session), they are NOT merged.
    """
    if not sessions:
        return []

    # Sort ascending for consistent merging forward in time
    sorted_sessions = sorted(sessions, key=lambda s: (s.start_time, s.end_time))

    merged: list[TimelineSession] = []
    current_group: list[TimelineSession] = []
    group_end = sorted_sessions[0].end_time

    for s in sorted_sessions:
        if not current_group:
            current_group.append(s)
            group_end = s.end_time
        else:
            gap = (s.start_time - group_end).total_seconds()
            if s.app_name == current_group[0].app_name and gap <= max_gap_seconds:
                current_group.append(s)
                if s.end_time > group_end:
                    group_end = s.end_time
            else:
                merged.append(_merge_group(current_group))
                current_group = [s]
                group_end = s.end_time

    if current_group:
        merged.append(_merge_group(current_group))

    if descending:
        merged.reverse()

    return merged


def _merge_group(group: list[TimelineSession]) -> TimelineSession:
    if not group:
        raise ValueError("Cannot merge an empty session group")
    if len(group) == 1:
        return group[0]

    total_duration = sum(s.duration_seconds for s in group)
    earliest_start = min(s.start_time for s in group)
    latest_end = max(s.end_time for s in group)

    return TimelineSession(
        app_name=group[0].app_name,
        window_title="",
        start_time=earliest_start,
        end_time=latest_end,
        duration_seconds=total_duration,
    )
