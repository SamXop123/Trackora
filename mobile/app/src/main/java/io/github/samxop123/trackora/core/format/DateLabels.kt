package io.github.samxop123.trackora.core.format

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

/** Date and clock strings used across screens. 24-hour clock, matching desktop Trackora. */
object DateLabels {

    private val clockFormatter = DateTimeFormatter.ofPattern("HH:mm", Locale.getDefault())
    private val mediumDate = DateTimeFormatter.ofPattern("EEE, MMM d", Locale.getDefault())
    private val longDate = DateTimeFormatter.ofPattern("EEEE, MMMM d", Locale.getDefault())
    private val weekdayShort = DateTimeFormatter.ofPattern("EEE", Locale.getDefault())
    private val weekdayLong = DateTimeFormatter.ofPattern("EEEE", Locale.getDefault())

    /** `14:22` */
    fun clock(epochMs: Long, zone: ZoneId): String =
        clockFormatter.format(Instant.ofEpochMilli(epochMs).atZone(zone))

    /** `14:22 – 14:38` */
    fun clockRange(startMs: Long, endMs: Long, zone: ZoneId): String = "${clock(startMs, zone)} – ${clock(endMs, zone)}"

    /** `Today`, `Yesterday`, else `Mon, Jun 9`. */
    fun relativeDay(date: LocalDate, today: LocalDate): String = when (date) {
        today -> "Today"
        today.minusDays(1) -> "Yesterday"
        else -> mediumDate.format(date)
    }

    /** `TODAY`, `YESTERDAY`, weekday within the last week, else the full date (desktop hero card). */
    fun heroOverline(date: LocalDate, today: LocalDate): String {
        val daysAgo = today.toEpochDay() - date.toEpochDay()
        return when {
            daysAgo == 0L -> "TODAY"
            daysAgo == 1L -> "YESTERDAY"
            daysAgo in 2..6 -> weekdayLong.format(date).uppercase(Locale.getDefault())
            else -> longDate.format(date).uppercase(Locale.getDefault())
        }
    }

    fun medium(date: LocalDate): String = mediumDate.format(date)

    fun weekdayShort(date: LocalDate): String = weekdayShort.format(date)

    /** Axis label for an hour of day: `12a`, `6a`, `12p`, `6p`, `11p`. */
    fun hourAxis(hour: Int): String {
        val h12 = if (hour % 12 == 0) 12 else hour % 12
        return "$h12${if (hour < 12) "a" else "p"}"
    }

    /** `14:00 – 15:00` */
    fun hourRange(hour: Int): String = "%02d:00 – %02d:00".format(Locale.ROOT, hour, (hour + 1) % 24)
}
