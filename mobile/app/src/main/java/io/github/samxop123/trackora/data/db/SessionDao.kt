package io.github.samxop123.trackora.data.db

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

@Dao
abstract class SessionDao {

    // ---- Writes -------------------------------------------------------------------------------

    /** Replaces a row with the same (packageName, startTimeEpochMs). */
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    abstract suspend fun upsertSessions(sessions: List<AppSessionEntity>): List<Long>

    /** Inserts imported sessions while preserving any existing (packageName, startTimeEpochMs) rows. */
    @Insert(onConflict = OnConflictStrategy.IGNORE)
    abstract suspend fun insertSessionsIgnoreConflicts(sessions: List<AppSessionEntity>): List<Long>

    @Query("SELECT * FROM app_sessions ORDER BY startTimeEpochMs ASC")
    abstract suspend fun getAllSessions(): List<AppSessionEntity>

    /** Returns the new row id, or -1 for a pickup that already exists (same timestamp). */
    @Insert(onConflict = OnConflictStrategy.IGNORE)
    abstract suspend fun insertPickups(pickups: List<PickupEventEntity>): List<Long>

    @Upsert
    abstract suspend fun upsertSyncState(state: SyncStateEntity)

    /**
     * Writes one sync batch and its cursor atomically, so a crash can never leave the cursor
     * ahead of the data (lost sessions) or behind it (sessions written twice).
     * @return number of pickups that were new.
     */
    @Transaction
    open suspend fun recordSyncBatch(
        sessions: List<AppSessionEntity>,
        pickups: List<PickupEventEntity>,
        state: SyncStateEntity,
    ): Int {
        if (sessions.isNotEmpty()) upsertSessions(sessions)
        val inserted = if (pickups.isNotEmpty()) insertPickups(pickups).count { it != -1L } else 0
        upsertSyncState(state)
        return inserted
    }

    // ---- Sync state ---------------------------------------------------------------------------

    @Query("SELECT * FROM sync_state WHERE id = '" + SyncStateEntity.USAGE_SYNC_ID + "' LIMIT 1")
    abstract suspend fun getSyncState(): SyncStateEntity?

    // ---- Sessions -----------------------------------------------------------------------------

    @Query("SELECT * FROM app_sessions WHERE dateKey = :dateKey ORDER BY startTimeEpochMs ASC")
    abstract suspend fun getSessionsForDate(dateKey: String): List<AppSessionEntity>

    @Query("SELECT * FROM app_sessions WHERE dateKey = :dateKey ORDER BY startTimeEpochMs ASC")
    abstract fun observeSessionsForDate(dateKey: String): Flow<List<AppSessionEntity>>

    /** Inclusive range; `yyyy-MM-dd` keys sort lexicographically in date order. */
    @Query(
        "SELECT * FROM app_sessions WHERE dateKey BETWEEN :startDateKey AND :endDateKey " +
            "ORDER BY startTimeEpochMs ASC",
    )
    abstract suspend fun getSessionsInRange(startDateKey: String, endDateKey: String): List<AppSessionEntity>

    @Query(
        "SELECT * FROM app_sessions WHERE dateKey BETWEEN :startDateKey AND :endDateKey " +
            "ORDER BY startTimeEpochMs ASC",
    )
    abstract fun observeSessionsInRange(startDateKey: String, endDateKey: String): Flow<List<AppSessionEntity>>

    // ---- Aggregates ---------------------------------------------------------------------------

    @Query(APP_TOTALS_FOR_DATE)
    abstract suspend fun getAppTotalsForDate(dateKey: String): List<AppUsageTotal>

    @Query(APP_TOTALS_FOR_DATE)
    abstract fun observeAppTotalsForDate(dateKey: String): Flow<List<AppUsageTotal>>

    @Query(APP_TOTALS_IN_RANGE)
    abstract fun observeAppTotalsInRange(startDateKey: String, endDateKey: String): Flow<List<AppUsageTotal>>

    @Query("SELECT COALESCE(SUM(durationSeconds), 0) FROM app_sessions WHERE dateKey = :dateKey")
    abstract suspend fun getTotalSecondsForDate(dateKey: String): Long

    @Query("SELECT COALESCE(SUM(durationSeconds), 0) FROM app_sessions WHERE dateKey = :dateKey")
    abstract fun observeTotalSecondsForDate(dateKey: String): Flow<Long>

    @Query(DAILY_TOTALS_IN_RANGE)
    abstract suspend fun getDailyTotalsInRange(startDateKey: String, endDateKey: String): List<DailyTotal>

    @Query(DAILY_TOTALS_IN_RANGE)
    abstract fun observeDailyTotalsInRange(startDateKey: String, endDateKey: String): Flow<List<DailyTotal>>

    // ---- Per-app ------------------------------------------------------------------------------

    @Query(
        "SELECT * FROM app_sessions WHERE packageName = :packageName " +
            "AND dateKey BETWEEN :startDateKey AND :endDateKey ORDER BY startTimeEpochMs ASC",
    )
    abstract fun observeSessionsForPackageInRange(
        packageName: String,
        startDateKey: String,
        endDateKey: String,
    ): Flow<List<AppSessionEntity>>

    @Query(KNOWN_APPS + " WHERE packageName = :packageName GROUP BY packageName")
    abstract suspend fun getKnownApp(packageName: String): KnownApp?

    @Query(KNOWN_APPS + " GROUP BY packageName ORDER BY appName COLLATE NOCASE ASC")
    abstract suspend fun getKnownApps(): List<KnownApp>

    // ---- Pickups ------------------------------------------------------------------------------

    @Query("SELECT COUNT(*) FROM pickup_events WHERE dateKey = :dateKey")
    abstract suspend fun getPickupCountForDate(dateKey: String): Int

    @Query("SELECT COUNT(*) FROM pickup_events WHERE dateKey = :dateKey")
    abstract fun observePickupCountForDate(dateKey: String): Flow<Int>

    @Query(
        "SELECT dateKey, COUNT(*) AS count FROM pickup_events " +
            "WHERE dateKey BETWEEN :startDateKey AND :endDateKey GROUP BY dateKey ORDER BY dateKey ASC",
    )
    abstract fun observeDailyPickupCountsInRange(startDateKey: String, endDateKey: String): Flow<List<DailyCount>>

    // ---- Storage summary ----------------------------------------------------------------------

    @Query("SELECT MIN(dateKey) FROM app_sessions")
    abstract fun observeEarliestDateKey(): Flow<String?>

    @Query("SELECT COUNT(*) FROM app_sessions")
    abstract fun observeSessionRowCount(): Flow<Int>

    @Query("SELECT COUNT(*) FROM pickup_events")
    abstract fun observePickupRowCount(): Flow<Int>

    // ---- Maintenance --------------------------------------------------------------------------

    @Query("DELETE FROM app_sessions")
    abstract suspend fun deleteAllSessions()

    @Query("DELETE FROM pickup_events")
    abstract suspend fun deleteAllPickups()

    @Query("DELETE FROM sync_state")
    abstract suspend fun deleteSyncState()

    @Query("DELETE FROM app_sessions WHERE startTimeEpochMs >= :fromEpochMs")
    abstract suspend fun deleteSessionsFrom(fromEpochMs: Long)

    @Query("DELETE FROM pickup_events WHERE timestampEpochMs >= :fromEpochMs")
    abstract suspend fun deletePickupsFrom(fromEpochMs: Long)

    /**
     * Deletes all sessions and pickups and moves the cursor to [cursor], so tracking continues from
     * that point instead of re-importing the history that was just cleared.
     */
    @Transaction
    open suspend fun clearAllData(cursor: SyncStateEntity) {
        deleteAllSessions()
        deleteAllPickups()
        upsertSyncState(cursor)
    }

    /**
     * Drops everything recorded at or after [fromEpochMs] and rewinds the cursor to just before it,
     * so the next sync rebuilds that window from Android's usage log. [fromEpochMs] must be a local
     * midnight: sessions are split there, so no stored session straddles the cut.
     */
    @Transaction
    open suspend fun resetWindow(fromEpochMs: Long, cursor: SyncStateEntity) {
        deleteSessionsFrom(fromEpochMs)
        deletePickupsFrom(fromEpochMs)
        upsertSyncState(cursor)
    }

    private companion object {
        const val APP_TOTALS_SELECT =
            "SELECT packageName, MAX(appName) AS appName, MAX(category) AS category, " +
                "SUM(durationSeconds) AS totalSeconds, COUNT(*) AS sessionCount FROM app_sessions "

        const val APP_TOTALS_FOR_DATE =
            APP_TOTALS_SELECT + "WHERE dateKey = :dateKey GROUP BY packageName ORDER BY totalSeconds DESC"

        const val APP_TOTALS_IN_RANGE =
            APP_TOTALS_SELECT + "WHERE dateKey BETWEEN :startDateKey AND :endDateKey " +
                "GROUP BY packageName ORDER BY totalSeconds DESC"

        const val DAILY_TOTALS_IN_RANGE =
            "SELECT dateKey, SUM(durationSeconds) AS totalSeconds FROM app_sessions " +
                "WHERE dateKey BETWEEN :startDateKey AND :endDateKey GROUP BY dateKey ORDER BY dateKey ASC"

        const val KNOWN_APPS =
            "SELECT packageName, MAX(appName) AS appName, MAX(category) AS category FROM app_sessions"
    }
}
