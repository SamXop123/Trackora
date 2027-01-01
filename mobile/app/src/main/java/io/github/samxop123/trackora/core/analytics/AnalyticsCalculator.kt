package io.github.samxop123.trackora.core.analytics

import io.github.samxop123.trackora.data.db.AppSessionEntity
import io.github.samxop123.trackora.data.db.AppUsageTotal
import io.github.samxop123.trackora.data.db.DailyCount
import io.github.samxop123.trackora.data.db.DailyTotal
import io.github.samxop123.trackora.tracker.AppCategory
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit

/** Seconds and share of one category. [percent] values of a breakdown always sum to 100. */
data class CategoryShare(
    val category: String,
    val seconds: Long,
    val fraction: Float,
    val percent: Int,
)

data class SessionStats(
    val sessionCount: Int,
    val totalSeconds: Long,
    val averageSessionSeconds: Long,
    val longestSessionSeconds: Long,
    val lastUsedEpochMs: Long?,
) {
    companion object {
        val EMPTY = SessionStats(0, 0, 0, 0, null)
    }
}

/**
 * Pure-Kotlin analytics shared by every screen. No Android types, so it runs in JVM unit tests.
 * Dates are local calendar dates; `dateKey`s are ISO `yyyy-MM-dd` strings as stored in Room.
 */
object AnalyticsCalculator {

    const val HOURS_PER_DAY = 24

    /**
     * Foreground seconds per local hour of day (index 0 = 00:00–01:00). Sessions that cross an hour
     * boundary are split at it, so a 14:50–15:20 session adds 10 minutes to hour 14 and 20 to hour 15.
     * Sessions from several days are summed by hour of day, which gives a "when do I use this" profile.
     */
    fun hourlyBuckets(sessions: List<AppSessionEntity>, zone: ZoneId): LongArray {
        val millis = LongArray(HOURS_PER_DAY)
        for (session in sessions) addSpan(millis, session.startTimeEpochMs, session.endTimeEpochMs, zone)
        return roundPreservingTotal(millis)
    }

    /**
     * Converts per-bucket milliseconds to whole seconds so that the buckets add up to the rounded
     * total (largest-remainder rounding). Plain per-bucket rounding can drift by a second per bucket.
     */
    fun roundPreservingTotal(millis: LongArray): LongArray {
        val seconds = LongArray(millis.size) { millis[it] / 1000 }
        val targetTotal = (millis.sum() + 500) / 1000
        var missing = targetTotal - seconds.sum()
        if (missing > 0) {
            val byRemainder = millis.indices.sortedByDescending { millis[it] % 1000 }
            for (index in byRemainder) {
                if (missing == 0L) break
                if (millis[index] % 1000 == 0L) continue
                seconds[index] += 1
                missing--
            }
        }
        return seconds
    }

    /** `days` consecutive date keys ending at (and including) [endDate], oldest first. */
    fun dateKeysEndingAt(endDate: LocalDate, days: Int): List<String> {
        require(days > 0) { "days must be positive" }
        return (days - 1 downTo 0).map { endDate.minusDays(it.toLong()).toString() }
    }

    /** One entry per day for the `days` ending at [endDate], oldest first; missing days are 0. */
    fun padDaily(totals: List<DailyTotal>, endDate: LocalDate, days: Int): List<DailyTotal> {
        val byKey = totals.groupBy { it.dateKey }.mapValues { (_, list) -> list.sumOf { it.totalSeconds } }
        return dateKeysEndingAt(endDate, days).map { DailyTotal(it, byKey[it] ?: 0L) }
    }

    /** Same as [padDaily] for counts (pickups). */
    fun padDailyCounts(counts: List<DailyCount>, endDate: LocalDate, days: Int): List<DailyCount> {
        val byKey = counts.groupBy { it.dateKey }.mapValues { (_, list) -> list.sumOf { it.count } }
        return dateKeysEndingAt(endDate, days).map { DailyCount(it, byKey[it] ?: 0) }
    }

    /** Sums sessions per `dateKey`, sorted by date. */
    fun dailyTotalsOf(sessions: List<AppSessionEntity>): List<DailyTotal> =
        sessions.groupBy { it.dateKey }
            .map { (key, list) -> DailyTotal(key, list.sumOf { it.durationSeconds }) }
            .sortedBy { it.dateKey }

    /**
     * Percentage change from [previous] to [current], e.g. 90 vs 120 is -25.0.
     * Null when there is no baseline (previous <= 0), because any change from zero is undefined.
     */
    fun percentChange(current: Long, previous: Long): Double? {
        if (previous <= 0) return null
        return (current - previous) * 100.0 / previous
    }

    /** Replaces each app's stored (auto-detected) category with the user's override, if any. */
    fun applyCategoryOverrides(totals: List<AppUsageTotal>, overrides: Map<String, String>): List<AppUsageTotal> =
        totals.map { total ->
            val override = overrides[total.packageName]?.takeIf { it.isNotBlank() }
            if (override == null || override == total.category) total else total.copy(category = override)
        }

    /** Seconds per category after overrides, largest first. Categories with no time are omitted. */
    fun categoryBreakdown(totals: List<AppUsageTotal>, overrides: Map<String, String>): List<CategoryShare> {
        val secondsByCategory = applyCategoryOverrides(totals, overrides)
            .filter { it.totalSeconds > 0 }
            .groupBy { it.category.ifBlank { AppCategory.OTHER.displayName } }
            .mapValues { (_, apps) -> apps.sumOf { it.totalSeconds } }
            .entries
            .sortedWith(compareByDescending<Map.Entry<String, Long>> { it.value }.thenBy { it.key })
        val total = secondsByCategory.sumOf { it.value }
        if (total <= 0) return emptyList()
        val percents = largestRemainderPercents(secondsByCategory.map { it.value })
        return secondsByCategory.mapIndexed { index, (category, seconds) ->
            CategoryShare(category, seconds, seconds.toFloat() / total, percents[index])
        }
    }

    /** Integer percentages of [values] that sum to exactly 100 (or are all 0 when the total is 0). */
    fun largestRemainderPercents(values: List<Long>): List<Int> {
        val total = values.sum()
        if (total <= 0) return values.map { 0 }
        val exact = values.map { it * 100.0 / total }
        val floors = exact.map { it.toInt() }.toMutableList()
        var missing = 100 - floors.sum()
        val byRemainder = exact.indices.sortedByDescending { exact[it] - floors[it] }
        for (index in byRemainder) {
            if (missing <= 0) break
            floors[index] += 1
            missing--
        }
        return floors
    }

    /**
     * Count, total, average and longest session. Stored rows are split at local midnight, so a row
     * ending exactly where the next row of the same app starts is joined back into one session first.
     */
    fun sessionStats(sessions: List<AppSessionEntity>): SessionStats {
        if (sessions.isEmpty()) return SessionStats.EMPTY
        val merged = mergeMidnightSplits(sessions)
        val total = merged.sumOf { it.second }
        return SessionStats(
            sessionCount = merged.size,
            totalSeconds = total,
            averageSessionSeconds = total / merged.size,
            longestSessionSeconds = merged.maxOf { it.second },
            lastUsedEpochMs = sessions.maxOf { it.endTimeEpochMs },
        )
    }

    /**
     * Average seconds per day over the part of the range that Trackora was actually tracking:
     * from the later of [rangeStart] and [firstTrackedDate] through [rangeEnd]. This keeps the
     * 30-day average honest during the first weeks after install.
     */
    fun dailyAverage(
        totalSeconds: Long,
        rangeStart: LocalDate,
        rangeEnd: LocalDate,
        firstTrackedDate: LocalDate?,
    ): Long {
        val days = trackedDays(rangeStart, rangeEnd, firstTrackedDate)
        return if (days == 0) 0 else totalSeconds / days
    }

    /** Number of days in [rangeStart]..[rangeEnd] on or after [firstTrackedDate]. */
    fun trackedDays(rangeStart: LocalDate, rangeEnd: LocalDate, firstTrackedDate: LocalDate?): Int {
        if (firstTrackedDate == null || firstTrackedDate.isAfter(rangeEnd)) return 0
        val start = if (firstTrackedDate.isAfter(rangeStart)) firstTrackedDate else rangeStart
        return (ChronoUnit.DAYS.between(start, rangeEnd) + 1).toInt()
    }

    /** The day with the most screen time, or null when every day is empty. Ties go to the latest day. */
    fun peakDay(daily: List<DailyTotal>): DailyTotal? =
        daily.filter { it.totalSeconds > 0 }.maxWithOrNull(compareBy<DailyTotal> { it.totalSeconds }.thenBy { it.dateKey })

    /** Returns (endEpochMs, seconds) per real session, oldest first. */
    private fun mergeMidnightSplits(sessions: List<AppSessionEntity>): List<Pair<Long, Long>> {
        val merged = ArrayList<Pair<Long, Long>>(sessions.size)
        var previous: AppSessionEntity? = null
        for (session in sessions.sortedBy { it.startTimeEpochMs }) {
            val continuesPrevious = previous?.let {
                it.packageName == session.packageName && it.endTimeEpochMs == session.startTimeEpochMs
            } ?: false
            if (continuesPrevious) {
                val (_, seconds) = merged.last()
                merged[merged.lastIndex] = session.endTimeEpochMs to (seconds + session.durationSeconds)
            } else {
                merged += session.endTimeEpochMs to session.durationSeconds
            }
            previous = session
        }
        return merged
    }

    private fun addSpan(buckets: LongArray, startMs: Long, endMs: Long, zone: ZoneId) {
        var cursor = startMs
        while (cursor < endMs) {
            val local = Instant.ofEpochMilli(cursor).atZone(zone)
            // ZonedDateTime.plusHours works on the instant time-line, so DST gaps/overlaps are safe.
            val hourEnd = local.truncatedTo(ChronoUnit.HOURS).plusHours(1).toInstant().toEpochMilli()
            val segmentEnd = minOf(endMs, hourEnd)
            buckets[local.hour] += segmentEnd - cursor
            cursor = segmentEnd
        }
    }
}
