package io.github.samxop123.trackora.core.time

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.time.LocalDate
import java.time.ZoneId

/**
 * The current local date as a flow. Screens derive "today", "yesterday" and date ranges from it,
 * so a single [refresh] (on resume, after a sync, at midnight) rolls every screen over together.
 */
class TodayProvider(
    private val clock: () -> Long = System::currentTimeMillis,
    private val zoneProvider: () -> ZoneId = ZoneId::systemDefault,
) {
    private val _today = MutableStateFlow(compute())
    val today: StateFlow<LocalDate> = _today.asStateFlow()

    fun refresh() {
        _today.value = compute()
    }

    fun zone(): ZoneId = zoneProvider()

    fun nowEpochMs(): Long = clock()

    /** Milliseconds from now until the next local midnight. */
    fun millisUntilNextMidnight(): Long {
        val now = clock()
        return (DateKeys.nextMidnightEpochMs(now, zoneProvider()) - now).coerceAtLeast(0)
    }

    private fun compute(): LocalDate = DateKeys.localDate(clock(), zoneProvider())
}
