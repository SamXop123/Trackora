package io.github.samxop123.trackora.core.time

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

/** Local-calendar date keys in `yyyy-MM-dd` form, matching the `dateKey` column in Room. */
object DateKeys {

    fun of(epochMs: Long, zone: ZoneId): String = localDate(epochMs, zone).toString()

    fun of(date: LocalDate): String = date.toString()

    fun localDate(epochMs: Long, zone: ZoneId): LocalDate =
        Instant.ofEpochMilli(epochMs).atZone(zone).toLocalDate()

    /** Epoch millis of local midnight at the start of [date]. DST-safe. */
    fun startOfDayEpochMs(date: LocalDate, zone: ZoneId): Long =
        date.atStartOfDay(zone).toInstant().toEpochMilli()

    /** Epoch millis of the next local midnight after the instant [epochMs]. */
    fun nextMidnightEpochMs(epochMs: Long, zone: ZoneId): Long =
        startOfDayEpochMs(localDate(epochMs, zone).plusDays(1), zone)
}
