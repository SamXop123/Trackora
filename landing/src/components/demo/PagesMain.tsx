"use client";
import { KeyboardEvent, useEffect, useMemo, useState } from "react";
import {
  ACTIVE_SESSION_SECONDS, APPS, categoryOf, categoryTotals, dateOf, fmtClock, fmtDuration, fmtHours, fmtLongDate,
  fmtShortDate, fmtWeekdayDate, hourLabel, indexOf, MONTHS, pct, TimelineEntry, TODAY_INDEX, WEEKDAYS,
} from "./data";
import { useDemo } from "./store";
import { AppIcon, BarChart, CategoryBadge, CategoryIcon, Chevron, Empty, PageHeader, Pills, Toggle } from "./ui";

/* ---------------------------------------------------------------- helpers */

let liveEpoch: number | null = null;

/** Seconds elapsed in the live "Trackora" session. Starts at the same value on server and client. */
function useLiveSeconds(active: boolean) {
  const [seconds, setSeconds] = useState(ACTIVE_SESSION_SECONDS);
  useEffect(() => {
    if (!active) return;
    liveEpoch ??= Date.now();
    const tick = () => setSeconds(ACTIVE_SESSION_SECONDS + Math.floor((Date.now() - (liveEpoch as number)) / 1000));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  return seconds;
}

const hourTicks = ["60m", "45m", "30m", "15m", "0m"];
const hourAxis = Array.from({ length: 24 }, (_, h) => (h % 3 === 0 ? hourLabel(h) : null));
const hourTip = (values: number[]) => (h: number) => ({ title: `${hourLabel(h)} – ${hourLabel(h + 1)}`, value: values[h] ? fmtDuration(values[h]) : "No activity" });

/* -------------------------------------------------------------- Dashboard */

function CurrentlyActive() {
  const { state } = useDemo();
  const paused = state.settings.pause !== null;
  const seconds = useLiveSeconds(!paused);
  return (
    <section className="td-card td-active">
      <p className="td-label td-label--accent">Currently active</p>
      <div className="td-active__row">
        {paused ? <span className="td-active__paused" aria-hidden="true">⏸</span> : <AppIcon app="trackora" size={44} />}
        <div>
          <strong>{paused ? "Tracking Paused" : "Trackora"}</strong>
          {paused ? <span className="td-active__sub">No sessions are being recorded</span> : <span className="td-active__time">{fmtDuration(seconds)}</span>}
        </div>
        {paused ? <span className="td-badge td-badge--muted">PAUSED</span> : <CategoryBadge category="Development" />}
      </div>
    </section>
  );
}

export function Dashboard() {
  const { state, dispatch, view, toast } = useDemo();
  const { day, mode, showMore } = state.dash;
  const isToday = day === TODAY_INDEX;
  const isYesterday = day === TODAY_INDEX - 1;
  const total = view.dayTotal(day);
  const apps = view.appTotals(day, day);
  const top = apps[0];
  const weekFrom = day - 6;

  const chart = useMemo(() => {
    if (mode === "day") {
      const values = view.hourly(day);
      return { values, tooltip: hourTip(values), xLabels: hourAxis, valueLabels: undefined, highlight: null as number | null };
    }
    const values = view.dayTotals(weekFrom, day);
    return {
      values,
      tooltip: (i: number) => ({ title: fmtWeekdayDate(weekFrom + i), value: values[i] ? fmtDuration(values[i]) : "No activity" }),
      xLabels: values.map((_, i) => WEEKDAYS[dateOf(weekFrom + i).weekday].slice(0, 3)),
      valueLabels: values.map((v) => (v ? fmtHours(v) : null)),
      highlight: 6,
    };
  }, [mode, view, day, weekFrom]);

  const stats = mode === "day"
    ? { screen: total, sessions: view.sessions(day).length, focused: top?.seconds ?? 0 }
    : { screen: view.rangeTotal(weekFrom, day), sessions: view.rangeSessionCount(weekFrom, day), focused: Math.round(view.rangeTotal(weekFrom, day) * 0.7) };

  const list = apps.slice(0, showMore ? 8 : 5);

  return (
    <div className="td-dash">
      <div className="td-toolbar">
        <div className="td-toolbar__date">
          <span className="td-datepill">
            <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
            {fmtLongDate(day)}
          </span>
          <button type="button" className="td-iconbtn" aria-label="Previous day" disabled={day <= 0} onClick={() => dispatch({ type: "dash", patch: { day: day - 1 } })}><Chevron dir="left" /></button>
          <button type="button" className="td-iconbtn" aria-label="Next day" disabled={isToday} onClick={() => dispatch({ type: "dash", patch: { day: day + 1 } })}><Chevron /></button>
        </div>
        <div className="td-toolbar__right">
          <div className="td-segment" role="group" aria-label="Chart range">
            {(["week", "day"] as const).map((m) => (
              <button key={m} type="button" className={mode === m ? "is-active" : ""} aria-pressed={mode === m} onClick={() => dispatch({ type: "dash", patch: { mode: m } })}>
                {m === "week" ? "Week" : "Day"}
              </button>
            ))}
          </div>
          <button type="button" className="td-iconbtn" aria-label="Refresh dashboard" onClick={() => toast({ title: "Dashboard refreshed", message: "Your dashboard has been updated." })}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v2.8h2.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
      </div>

      <div className="td-dash__grid">
        <section className="td-card td-today">
          <div>
            <p className="td-label td-label--accent">{isToday ? "Today" : isYesterday ? "Yesterday" : fmtLongDate(day)}</p>
            <strong className="td-today__time">{fmtDuration(total)}</strong>
            <p className="td-today__sub">{isToday ? "Today's" : isYesterday ? "Yesterday's" : `${fmtLongDate(day)}'s`} Screen Time</p>
            <span className="td-chip">{top ? `Top app: ${APPS[top.app].name}` : "No activity recorded"}</span>
          </div>
          <span className="td-clock" aria-hidden="true"><i /><i /><b /></span>
        </section>

        <CurrentlyActive />

        <section className="td-card td-activity">
          <p className="td-label">{mode === "day" ? "Activity timeline" : "Weekly activity"}</p>
          <p className="td-card__sub">A clear view of screen pressure and focus rhythms</p>
          <div className="td-chartbox">
            <BarChart
              key={mode}
              label={mode === "day" ? `Screen time per hour on ${fmtLongDate(day)}` : `Screen time per day for the week ending ${fmtLongDate(day)}`}
              values={chart.values}
              max={mode === "day" ? 3600 : undefined}
              yTicks={mode === "day" ? hourTicks : undefined}
              xLabels={chart.xLabels}
              valueLabels={chart.valueLabels}
              highlight={chart.highlight}
              tooltip={chart.tooltip}
              variant={mode === "day" ? "pill" : "rounded"}
              onSelect={mode === "week" ? (i) => { if (weekFrom + i >= 0) dispatch({ type: "dash", patch: { day: weekFrom + i } }); } : undefined}
              height={232}
            />
          </div>
          <dl className="td-stats">
            <div><dt>◷ <b>{fmtDuration(stats.screen)}</b></dt><dd>Total screen time</dd></div>
            <div><dt># <b>{stats.sessions.toLocaleString("en-US")}</b></dt><dd>Total sessions</dd></div>
            <div><dt>◎ <b>{fmtDuration(stats.focused)}</b></dt><dd>Focused time</dd></div>
          </dl>
        </section>

        <section className="td-card td-topapps">
          <div className="td-topapps__head">
            <div>
              <h4>Top Applications</h4>
              <p>{apps.length} apps tracked {isToday ? "today" : `on ${fmtShortDate(day)}`} · {fmtDuration(total)} total</p>
            </div>
            <button type="button" className="td-link" onClick={() => { dispatch({ type: "apps", patch: { range: "today", detail: null } }); dispatch({ type: "navigate", page: "applications" }); }}>View All</button>
          </div>
          {list.length ? (
            <ul className="td-toplist">
              {list.map((row) => (
                <li key={row.app}>
                  <AppIcon app={row.app} size={32} />
                  <div>
                    <div className="td-toplist__line"><strong>{APPS[row.app].name}</strong><span>{fmtDuration(row.seconds)}</span></div>
                    <span className="td-bar"><i style={{ width: `${Math.max(2, (row.seconds / apps[0].seconds) * 100)}%` }} /></span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty glyph="⊞" title="No application usage tracked yet" text="Start using apps and Trackora will show your usage here" />
          )}
          {apps.length > 5 ? (
            <button type="button" className="td-ghostbtn" onClick={() => dispatch({ type: "dash", patch: { showMore: !showMore } })}>{showMore ? "Show Less" : "Show More"}</button>
          ) : null}
        </section>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- Timeline */

function TimelineCard({ entry, live, selected, onToggle }: { entry: TimelineEntry; live: boolean; selected: boolean; onToggle: () => void }) {
  const { state } = useDemo();
  const app = APPS[entry.app];
  const showTitle = app.titles.length > 1;
  return (
    <li>
      <button type="button" className={`td-tlcard ${selected ? "is-selected" : ""}`} aria-expanded={selected} onClick={onToggle}>
        <AppIcon app={entry.app} size={30} />
        <span className="td-tlcard__text">
          <strong>{app.name}{live ? <em className="td-live">Active now</em> : null}</strong>
          {showTitle ? <span>{entry.title}</span> : null}
        </span>
        <span className="td-tlcard__time">
          <b>{fmtDuration(entry.seconds)}</b>
          <span>{fmtClock(entry.start)} → {live ? "now" : fmtClock(entry.end)}</span>
        </span>
      </button>
      {selected ? (
        <dl className="td-tldetail">
          <div><dt>Category</dt><dd><CategoryBadge category={categoryOf(entry.app, state.categoryOverrides)} /></dd></div>
          <div><dt>Started</dt><dd>{fmtClock(entry.start)}</dd></div>
          <div><dt>Ended</dt><dd>{live ? "Still active" : fmtClock(entry.end)}</dd></div>
          <div><dt>Duration</dt><dd>{fmtDuration(entry.seconds)}</dd></div>
          <div className="is-wide"><dt>Window title</dt><dd>{entry.title}</dd></div>
          {entry.parts > 1 ? <div className="is-wide"><dt>Merged</dt><dd>{entry.parts} consecutive sessions. Turn on Detailed Sessions to see each one.</dd></div> : null}
        </dl>
      ) : null}
    </li>
  );
}

export function Timeline() {
  const { state, dispatch, view } = useDemo();
  const { offset, detailed, selected, limit } = state.timeline;
  const index = TODAY_INDEX - offset;
  const entries = useMemo(() => (detailed ? view.detailed(index) : view.merged(index)).slice().reverse(), [detailed, view, index]);
  const top = view.appTotals(index, index)[0];
  const longest = entries.reduce((max, e) => Math.max(max, e.seconds), 0);
  const shown = entries.slice(0, limit);
  const lastId = view.sessions(index).at(-1)?.id;

  const groups: { hour: number; items: TimelineEntry[] }[] = [];
  for (const entry of shown) {
    const hour = Math.floor(entry.start / 3600);
    if (groups.at(-1)?.hour !== hour) groups.push({ hour, items: [] });
    groups[groups.length - 1].items.push(entry);
  }

  const word = offset === 0 ? "TODAY" : "YESTERDAY";
  return (
    <div>
      <PageHeader title="Timeline" subtitle={offset === 0 ? "Today's activity feed" : "Yesterday's activity feed"}>
        <Pills label="Day" options={[["0", "Today"], ["1", "Yesterday"]]} value={String(offset) as "0" | "1"} onChange={(v) => dispatch({ type: "timeline", patch: { offset: Number(v) as 0 | 1, selected: null, limit: 14 } })} />
        <label className="td-togglelabel">
          Detailed Sessions
          <Toggle label="Detailed Sessions" checked={detailed} onChange={(value) => dispatch({ type: "timeline", patch: { detailed: value, selected: null } })} />
        </label>
      </PageHeader>

      <div className="td-chips">
        <div className="td-card td-sumchip"><span>⊞ Sessions {word.toLowerCase()}</span><strong>{entries.length}</strong></div>
        <div className="td-card td-sumchip"><span>◷ Longest session</span><strong>{longest ? fmtDuration(longest) : "—"}</strong></div>
        <div className="td-card td-sumchip"><span>◎ Most used app</span><strong>{top ? APPS[top.app].name : "—"}</strong></div>
      </div>

      {entries.length ? (
        <div className="td-feed">
          {groups.map((group) => (
            <section key={`${group.hour}-${group.items[0].id}`} className="td-feed__group" aria-label={hourLabel(group.hour)}>
              <h4><span>{hourLabel(group.hour)}</span><i /></h4>
              <ul>
                {group.items.map((entry) => (
                  <TimelineCard
                    key={entry.id}
                    entry={entry}
                    live={offset === 0 && entry.id === lastId}
                    selected={selected === entry.id}
                    onToggle={() => dispatch({ type: "timeline", patch: { selected: selected === entry.id ? null : entry.id } })}
                  />
                ))}
              </ul>
            </section>
          ))}
          {entries.length > limit ? (
            <button type="button" className="td-ghostbtn td-ghostbtn--center" onClick={() => dispatch({ type: "timeline", patch: { limit: limit + 14 } })}>
              Show More
            </button>
          ) : null}
        </div>
      ) : (
        <Empty glyph="◔" title="No activity recorded yet" text="Start using apps and your timeline will appear here" />
      )}
    </div>
  );
}

/* --------------------------------------------------------------- Calendar */

const FIRST_MONTH = (() => { const d = dateOf(0); return d.y * 12 + d.m; })();
const TODAY_MONTH = (() => { const d = dateOf(TODAY_INDEX); return d.y * 12 + d.m; })();

function tier(seconds: number) {
  if (seconds <= 0) return 0;
  if (seconds < 1.5 * 3600) return 1;
  if (seconds < 5 * 3600) return 2;
  return 3;
}

export function CalendarPage() {
  const { state, dispatch, view } = useDemo();
  const { y, m, selected } = state.calendar;
  const monthKey = y * 12 + m;
  const first = indexOf(y, m, 1);
  const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const lead = dateOf(first).weekday;
  const rows = Math.ceil((lead + daysInMonth) / 7);
  const cells = Array.from({ length: rows * 7 }, (_, i) => first - lead + i);

  const monthDays = Array.from({ length: daysInMonth }, (_, i) => first + i).filter((i) => i >= 0 && i <= TODAY_INDEX);
  const monthTotals = monthDays.map((i) => view.dayTotal(i));
  const monthTotal = monthTotals.reduce((a, b) => a + b, 0);
  const activeDays = monthTotals.filter(Boolean).length;
  const peakIdx = monthTotals.length ? monthDays[monthTotals.indexOf(Math.max(...monthTotals))] : -1;

  const goMonth = (key: number) => dispatch({ type: "calendar", patch: { y: Math.floor(key / 12), m: key % 12 } });
  const selectDay = (index: number) => {
    const target = Math.min(TODAY_INDEX, Math.max(0, index));
    const d = dateOf(target);
    dispatch({ type: "calendar", patch: { selected: target, y: d.y, m: d.m } });
    return target;
  };

  const onKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!delta) return;
    event.preventDefault();
    const target = selectDay(selected + delta);
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`[data-day="${target}"]`)?.focus());
  };

  const apps = view.appTotals(selected, selected);
  const total = view.dayTotal(selected);
  const cats = categoryTotals(apps, state.categoryOverrides);
  const isToday = selected === TODAY_INDEX;
  const sel = dateOf(selected);

  return (
    <div>
      <PageHeader title="Calendar" subtitle="See how your time changed day by day.">
        <div className="td-monthnav">
          <button type="button" className="td-iconbtn td-iconbtn--text" onClick={() => { goMonth(TODAY_MONTH); selectDay(TODAY_INDEX); }}>Today</button>
          <button type="button" className="td-iconbtn" aria-label="Previous month" disabled={monthKey <= FIRST_MONTH} onClick={() => goMonth(monthKey - 1)}><Chevron dir="left" /></button>
          <strong aria-live="polite">{MONTHS[m]} {y}</strong>
          <button type="button" className="td-iconbtn" aria-label="Next month" disabled={monthKey >= TODAY_MONTH} onClick={() => goMonth(monthKey + 1)}><Chevron /></button>
        </div>
      </PageHeader>

      <div className="td-chips td-chips--4">
        <div className="td-card td-statblock"><span>Month screen time</span><strong>{fmtDuration(monthTotal)}</strong><small>{MONTHS[m]} {y}</small></div>
        <div className="td-card td-statblock"><span>Active days</span><strong>{activeDays}</strong><small>of {monthDays.length} days</small></div>
        <div className="td-card td-statblock"><span>Daily average</span><strong>{activeDays ? fmtDuration(monthTotal / activeDays) : "—"}</strong><small>per active day</small></div>
        <div className="td-card td-statblock"><span>Most active day</span><strong>{peakIdx >= 0 && monthTotal ? fmtShortDate(peakIdx) : "—"}</strong><small>{peakIdx >= 0 && monthTotal ? fmtDuration(view.dayTotal(peakIdx)) : "No activity"}</small></div>
      </div>

      <div className="td-cal">
        <section className="td-card td-cal__grid" aria-label={`${MONTHS[m]} ${y}`}>
          <div className="td-cal__weekdays" aria-hidden="true">{WEEKDAYS.map((d) => <span key={d}>{d.slice(0, 3)}</span>)}</div>
          <div className="td-cal__cells" style={{ gridTemplateRows: `repeat(${rows}, 1fr)` }}>
            {cells.map((index) => {
              const d = dateOf(index);
              const inMonth = d.m === m;
              const future = index > TODAY_INDEX;
              const seconds = index >= 0 && !future ? view.dayTotal(index) : 0;
              const t = inMonth ? tier(seconds) : 0;
              return (
                <button
                  key={index}
                  type="button"
                  data-day={index}
                  className={`td-day tier-${t} ${inMonth ? "" : "is-outside"} ${index === selected ? "is-selected" : ""} ${index === TODAY_INDEX ? "is-today" : ""}`}
                  disabled={future || index < 0}
                  tabIndex={index === selected ? 0 : -1}
                  aria-pressed={index === selected}
                  aria-label={`${fmtWeekdayDate(index)}, ${seconds ? fmtDuration(seconds) : "no activity"}`}
                  onClick={() => selectDay(index)}
                  onKeyDown={onKey}
                >
                  <span className="td-day__num">{d.d}</span>
                  {t ? <i className="td-day__pill" /> : null}
                  <span className="td-day__dur">{inMonth && seconds ? fmtDuration(seconds) : ""}</span>
                </button>
              );
            })}
          </div>
          <div className="td-cal__legend" aria-hidden="true">
            <span>Less</span><i className="tier-1" /><i className="tier-2" /><i className="tier-3" /><span>More</span>
          </div>
        </section>

        <aside className="td-card td-cal__panel" aria-live="polite">
          <div className="td-cal__panelhead">
            <div>
              <strong>{fmtWeekdayDate(selected)}</strong>
              <span>{isToday ? "Today's Activity" : `${MONTHS[sel.m]} ${sel.y}`}</span>
            </div>
            {isToday ? <span className="td-badge">TODAY</span> : null}
          </div>
          {total ? (
            <>
              <dl className="td-cal__stats">
                <div><dt>Total time</dt><dd>{fmtDuration(total)}</dd></div>
                <div><dt>Apps used</dt><dd>{apps.length}</dd></div>
                <div className="is-wide"><dt>Top application</dt><dd>{APPS[apps[0].app].name}</dd></div>
              </dl>
              <p className="td-label">Categories</p>
              <ul className="td-catlist">
                {cats.map((c) => (
                  <li key={c.category}>
                    <CategoryIcon category={c.category} size={14} />
                    <span>{c.category} {pct(c.seconds, total)}%</span>
                  </li>
                ))}
              </ul>
              <p className="td-label">Major usage</p>
              <ul className="td-minilist">
                {apps.slice(0, 5).map((row) => (
                  <li key={row.app}><AppIcon app={row.app} size={22} /><span>{APPS[row.app].name}</span><b>{fmtDuration(row.seconds)}</b></li>
                ))}
              </ul>
            </>
          ) : (
            <p className="td-cal__none">No activity recorded for this day.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
