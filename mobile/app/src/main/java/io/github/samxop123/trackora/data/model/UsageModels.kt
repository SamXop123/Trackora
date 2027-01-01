package io.github.samxop123.trackora.data.model

import androidx.compose.runtime.Immutable
import io.github.samxop123.trackora.core.analytics.AnalyticsCalculator
import io.github.samxop123.trackora.core.analytics.CategoryShare
import io.github.samxop123.trackora.data.db.DailyCount
import io.github.samxop123.trackora.data.db.DailyTotal

/**
 * Immutable 24-slot hour-of-day histogram in seconds. Wraps the `LongArray` produced by
 * [AnalyticsCalculator.hourlyBuckets] so models get value equality and Compose stability.
 */
@Immutable
class HourlyDistribution(seconds: LongArray) {

    private val values: LongArray = seconds.copyOf(AnalyticsCalculator.HOURS_PER_DAY)

    operator fun get(hour: Int): Long = values[hour]

    val size: Int get() = values.size

    val maxSeconds: Long get() = values.maxOrNull() ?: 0L

    val totalSeconds: Long get() = values.sum()

    /** Hour with the most usage, or null when empty. Ties go to the earliest hour. */
    val peakHour: Int?
        get() = values.indices.filter { values[it] > 0 }.maxByOrNull { values[it] }

    fun toLongArray(): LongArray = values.copyOf()

    override fun equals(other: Any?): Boolean = other is HourlyDistribution && values.contentEquals(other.values)

    override fun hashCode(): Int = values.contentHashCode()

    override fun toString(): String = "HourlyDistribution(${values.joinToString()})"

    companion object {
        val EMPTY = HourlyDistribution(LongArray(AnalyticsCalculator.HOURS_PER_DAY))
    }
}

/** One app row in any list, with the user's category override already applied. */
@Immutable
data class AppUsageItem(
    val packageName: String,
    val appName: String,
    val category: String,
    val totalSeconds: Long,
    val sessionCount: Int,
    /** Share of all screen time in the same period, 0..1. */
    val shareOfTotal: Float,
    val isExcluded: Boolean,
)

@Immutable
data class DashboardData(
    val dateKey: String,
    val totalSeconds: Long,
    val pickups: Int,
    val sessionCount: Int,
    val appCount: Int,
    /** The five apps with the most time on [dateKey]. */
    val topApps: List<AppUsageItem>,
    val hourly: HourlyDistribution,
    val previousDayTotalSeconds: Long,
    /** Change vs the previous day in percent; null when the previous day has no data. */
    val deltaPercent: Double?,
    val isTrackingPaused: Boolean,
) {
    companion object {
        fun empty(dateKey: String) =
            DashboardData(dateKey, 0, 0, 0, 0, emptyList(), HourlyDistribution.EMPTY, 0, null, false)
    }
}

@Immutable
data class TimelineEntry(
    val id: Long,
    val packageName: String,
    val appName: String,
    val category: String,
    val startTimeEpochMs: Long,
    val endTimeEpochMs: Long,
    val durationSeconds: Long,
    val isExcluded: Boolean,
)

/** Sessions that started within one local hour, e.g. 14:00–14:59. */
@Immutable
data class TimelineHourGroup(
    val hour: Int,
    val totalSeconds: Long,
    val entries: List<TimelineEntry>,
)

@Immutable
data class TimelineData(
    val dateKey: String,
    val totalSeconds: Long,
    val sessionCount: Int,
    val pickups: Int,
    val newestFirst: Boolean,
    val groups: List<TimelineHourGroup>,
) {
    companion object {
        fun empty(dateKey: String) = TimelineData(dateKey, 0, 0, 0, true, emptyList())
    }
}

@Immutable
data class ApplicationsData(
    val rangeDays: Int,
    /** Apps matching the search and category filter, most used first. */
    val apps: List<AppUsageItem>,
    /** Screen time of all apps in the range, before filtering. Shares are relative to this. */
    val rangeTotalSeconds: Long,
    val filteredTotalSeconds: Long,
    /** Categories present in the range (before filtering), in Trackora's category order. */
    val availableCategories: List<String>,
    val totalAppCount: Int,
) {
    companion object {
        fun empty(rangeDays: Int) = ApplicationsData(rangeDays, emptyList(), 0, 0, emptyList(), 0)
    }
}

@Immutable
data class AppDeepDiveData(
    val packageName: String,
    val appName: String,
    /** Category shown everywhere: the override if set, otherwise [detectedCategory]. */
    val category: String,
    val detectedCategory: String,
    val categoryOverride: String?,
    val isExcluded: Boolean,
    val distractionLimitMinutes: Int?,
    val rangeDays: Int,
    val totalSeconds: Long,
    val sessionCount: Int,
    val averageSessionSeconds: Long,
    val longestSessionSeconds: Long,
    val dailyAverageSeconds: Long,
    val lastUsedEpochMs: Long?,
    /** Always the last 7 days (oldest first), independent of [rangeDays]. */
    val trend7Days: List<DailyTotal>,
    /** Hour-of-day profile over [rangeDays]. */
    val hourly: HourlyDistribution,
)

@Immutable
data class InsightsData(
    val rangeDays: Int,
    val todayKey: String,
    /** One entry per day, oldest first, zero-padded. */
    val daily: List<DailyTotal>,
    val totalSeconds: Long,
    val dailyAverageSeconds: Long,
    val peakDay: DailyTotal?,
    val pickupsDaily: List<DailyCount>,
    val totalPickups: Int,
    val averagePickupsPerDay: Double,
    val categories: List<CategoryShare>,
    /** Days in the range that Trackora was tracking (used for averages). */
    val trackedDays: Int,
) {
    companion object {
        fun empty(rangeDays: Int, todayKey: String) =
            InsightsData(rangeDays, todayKey, emptyList(), 0, 0, null, emptyList(), 0, 0.0, emptyList(), 0)
    }
}

@Immutable
data class StorageSummary(
    val sessionRows: Int,
    val pickupRows: Int,
    val earliestDateKey: String?,
)

/** An app that can be added to the excluded list or distraction timers. */
@Immutable
data class SelectableApp(
    val packageName: String,
    val label: String,
)

/** Configured daily distraction limit paired with today's usage total. */
@Immutable
data class DistractionTimerItem(
    val packageName: String,
    val appName: String,
    val limitMinutes: Int,
    val usedSecondsToday: Long,
) {
    val limitSeconds: Long get() = limitMinutes * 60L
    val progressFraction: Float
        get() = if (limitSeconds <= 0L) 0f else (usedSecondsToday.toFloat() / limitSeconds).coerceIn(0f, 1f)
    val isReached: Boolean get() = limitSeconds > 0L && usedSecondsToday >= limitSeconds
}
