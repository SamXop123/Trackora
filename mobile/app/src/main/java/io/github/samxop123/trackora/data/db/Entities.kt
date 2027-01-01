package io.github.samxop123.trackora.data.db

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

/**
 * One closed foreground session, clipped to a single local day.
 * The unique (packageName, startTimeEpochMs) index makes re-inserting the same session a no-op
 * replace, as a second line of defence behind the sessionizer cursor.
 */
@Entity(
    tableName = "app_sessions",
    indices = [
        Index(value = ["dateKey"]),
        Index(value = ["packageName", "startTimeEpochMs"], unique = true),
    ],
)
data class AppSessionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val packageName: String,
    val appName: String,
    val category: String,
    val startTimeEpochMs: Long,
    val endTimeEpochMs: Long,
    val durationSeconds: Long,
    /** Local `yyyy-MM-dd`. */
    val dateKey: String,
)

@Entity(
    tableName = "pickup_events",
    indices = [
        Index(value = ["timestampEpochMs"], unique = true),
        Index(value = ["dateKey"]),
    ],
)
data class PickupEventEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val timestampEpochMs: Long,
    val dateKey: String,
)

/** Singleton row holding the incremental sync cursor. */
@Entity(tableName = "sync_state")
data class SyncStateEntity(
    @PrimaryKey val id: String = USAGE_SYNC_ID,
    val lastProcessedEventEpochMs: Long,
    /** Once true, pickups are counted from KEYGUARD_HIDDEN only (see UsageSessionizer). */
    val keyguardEventsObserved: Boolean = false,
) {
    companion object {
        const val USAGE_SYNC_ID = "usage_sync"
    }
}

/** Per-app aggregate for one day. */
data class AppUsageTotal(
    val packageName: String,
    val appName: String,
    val category: String,
    val totalSeconds: Long,
    val sessionCount: Int,
)

/** Total screen time for one day. */
data class DailyTotal(
    val dateKey: String,
    val totalSeconds: Long,
)

/** A per-day count, e.g. pickups. */
data class DailyCount(
    val dateKey: String,
    val count: Int,
)

/** An app that has at least one stored session. `category` is the auto-detected one. */
data class KnownApp(
    val packageName: String,
    val appName: String,
    val category: String,
)
