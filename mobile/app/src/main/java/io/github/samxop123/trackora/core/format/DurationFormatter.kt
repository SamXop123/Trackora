package io.github.samxop123.trackora.core.format

import java.util.Locale

/** Human-friendly duration strings shared by every screen. */
object DurationFormatter {

    /** `2h 14m`, `3h`, `45m`, `12s`. Negative input is treated as zero. */
    fun compact(totalSeconds: Long): String {
        val s = totalSeconds.coerceAtLeast(0)
        val hours = s / 3600
        val minutes = (s % 3600) / 60
        val seconds = s % 60
        return when {
            hours > 0 && minutes > 0 -> "${hours}h ${minutes}m"
            hours > 0 -> "${hours}h"
            minutes > 0 -> "${minutes}m"
            else -> "${seconds}s"
        }
    }

    /** Short chart-axis label: `0`, `15m`, `1h`, `1.5h`, `12h`. */
    fun axis(totalSeconds: Long): String {
        val s = totalSeconds.coerceAtLeast(0)
        return when {
            s == 0L -> "0"
            s < 3600 -> "${(s + 30) / 60}m"
            s % 3600 == 0L -> "${s / 3600}h"
            else -> String.format(Locale.ROOT, "%.1fh", s / 3600.0)
        }
    }
}
