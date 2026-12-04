"use client";
import { useMemo } from "react";
import {
  APPS, AppId, CATEGORIES, Category, categoryOf, categoryTotals, CATEGORY_COLORS, dateOf, exportRows, fmtClock,
  fmtDayMonth, fmtDuration, fmtLongDate, fmtShortDate, hourLabel, indexOf, MONTHS, pct, TODAY_INDEX, WEEKDAYS,
} from "./data";
import { AppRange, ReportRange, useDemo } from "./store";
import { AppIcon, BarChart, CategoryBadge, CategoryIcon, Chevron, Empty, PageHeader, Pills } from "./ui";

const RANGE_DAYS: Record<AppRange, number> = { today: 1, "7": 7, "30": 30 };
const RANGE_TEXT: Record<AppRange, string> = { today: "today", "7": "the last 7 days", "30": "the last 30 days" };
const hourAxis = Array.from({ length: 24 }, (_, h) => (h % 6 === 0 || h === 23 ? hourLabel(h) : null));

function lastActive(day: number, end: number) {
  return day === TODAY_INDEX ? fmtClock(end).toLowerCase() : fmtShortDate(day);
}

/* ----------------------------------------------------------- Applications */

function AppDetail({ app, from }: { app: AppId; from: number }) {
  const { state, dispatch, view } = useDemo();
  const range = state.apps.range;
  const row = view.appTotals(from, TODAY_INDEX).find((r) => r.app === app);
  const category = categoryOf(app, state.categoryOverrides);
  const excluded = state.settings.excluded.includes(app);
  const trend = view.appDaily(app, TODAY_INDEX - 6, TODAY_INDEX);
  const hours = view.rangeHourly(from, TODAY_INDEX, app);
  const peak = hours.indexOf(Math.max(...hours));
  const titles = view.appTitles(app, from, TODAY_INDEX);

  return (
    <div className="td-deep">
      <button type="button" className="td-back" onClick={() => dispatch({ type: "apps", patch: { detail: null } })}>
        <Chevron dir="left" /> Applications
      </button>
      <section className="td-card td-deep__head">
        <AppIcon app={app} size={52} />
        <div className="td-deep__title">
          <div><h3>{APPS[app].name}</h3><CategoryBadge category={category} />{excluded ? <span className="td-badge td-badge--danger">EXCLUDED</span> : null}</div>
          <p>{range === "today" ? "Activity today" : `Activity across ${RANGE_TEXT[range]}`}</p>
        </div>
        <div className="td-deep__actions">
          <label className="td-select">
            <span>Category:</span>
            <select value={category} onChange={(e) => dispatch({ type: "category", app, category: e.target.value as Category })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <button type="button" className={`td-btn ${excluded ? "" : "td-btn--danger"}`} onClick={() => dispatch({ type: "exclude", app, excluded: !excluded })}>
            {excluded ? "Include in Tracking" : "Exclude from Tracking"}
          </button>
        </div>
      </section>

      {row ? (
        <>
          <div className="td-metrics">
            <div className="td-card"><span>Total Time</span><strong>{fmtDuration(row.seconds)}</strong><small>{RANGE_TEXT[range]}</small></div>
            <div className="td-card"><span>Sessions</span><strong>{row.sessions}</strong><small>recorded</small></div>
            <div className="td-card"><span>Avg Session</span><strong>{fmtDuration(row.seconds / row.sessions)}</strong><small>per session</small></div>
            <div className="td-card"><span>Longest Session</span><strong>{fmtDuration(row.longest)}</strong><small>single stretch</small></div>
            <div className="td-card"><span>Peak Hour</span><strong>{hourLabel(peak)}</strong><small>{fmtDuration(hours[peak])} total</small></div>
          </div>
          <div className="td-deep__charts">
            <section className="td-card">
              <p className="td-label">7-day trend</p>
              <BarChart
                label={`${APPS[app].name} time per day for the last 7 days`}
                values={trend}
                xLabels={trend.map((_, i) => WEEKDAYS[dateOf(TODAY_INDEX - 6 + i).weekday].slice(0, 3))}
                highlight={6}
                tooltip={(i) => ({ title: fmtShortDate(TODAY_INDEX - 6 + i), value: trend[i] ? fmtDuration(trend[i]) : "No activity" })}
                height={150}
              />
            </section>
            <section className="td-card">
              <p className="td-label">Peak hours</p>
              <BarChart
                label={`${APPS[app].name} time per hour`}
                values={hours}
                xLabels={hourAxis}
                highlight={peak}
                tooltip={(h) => ({ title: `${hourLabel(h)} – ${hourLabel(h + 1)}`, value: hours[h] ? fmtDuration(hours[h]) : "No activity" })}
                height={150}
                variant="pill"
              />
            </section>
          </div>
          <section className="td-card td-titles">
            <div className="td-titles__head"><p className="td-label">Window-title breakdown</p><span>{titles.length} {titles.length === 1 ? "title" : "titles"}</span></div>
            <ul>
              {titles.map((t) => (
                <li key={t.title}>
                  <span className="td-titles__name">{t.title}</span>
                  <span className="td-bar"><i style={{ width: `${(t.seconds / titles[0].seconds) * 100}%` }} /></span>
                  <span className="td-titles__count">{t.count} {t.count === 1 ? "session" : "sessions"}</span>
                  <b>{fmtDuration(t.seconds)}</b>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <Empty glyph="⊞" title="No usage in this range" text="Choose a longer range to see this application's activity." />
      )}
    </div>
  );
}

export function Applications() {
  const { state, dispatch, view } = useDemo();
  const { range, detail } = state.apps;
  const from = TODAY_INDEX - RANGE_DAYS[range] + 1;
  const apps = view.appTotals(from, TODAY_INDEX);

  if (detail) return <AppDetail app={detail} from={from} />;

  return (
    <div>
      <PageHeader title="Applications" subtitle="See where your time goes" />
      <div className="td-filterrow">
        <Pills label="Range" options={[["today", "Today"], ["7", "Last 7 Days"], ["30", "Last 30 Days"]]} value={range} onChange={(value) => dispatch({ type: "apps", patch: { range: value } })} />
        <span>{apps.length} applications</span>
      </div>
      {apps.length ? (
        <ul className="td-applist">
          {apps.map((row) => (
            <li key={row.app}>
              <button type="button" className="td-card td-approw" onClick={() => dispatch({ type: "apps", patch: { detail: row.app } })} aria-label={`${APPS[row.app].name}, ${fmtDuration(row.seconds)}. Open details`}>
                <AppIcon app={row.app} size={36} />
                <span className="td-approw__text">
                  <strong>{APPS[row.app].name}{state.settings.excluded.includes(row.app) ? <span className="td-badge td-badge--danger">EXCLUDED</span> : null}</strong>
                  <span>{row.sessions} {row.sessions === 1 ? "session" : "sessions"} · Last active {lastActive(row.lastDay, row.lastEnd)}</span>
                </span>
                <b>{fmtDuration(row.seconds)}</b>
                <Chevron />
                <span className="td-approw__bar"><i style={{ width: `${(row.seconds / apps[0].seconds) * 100}%` }} /></span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Empty glyph="⊞" title="No application usage tracked yet" text="Start using apps and Trackora will show your usage here" />
      )}
    </div>
  );
}

/* --------------------------------------------------------------- Insights */

export function Insights() {
  const { state, view } = useDemo();
  const today = TODAY_INDEX;
  const apps = view.appTotals(today, today);
  const total = view.dayTotal(today);
  const merged = view.merged(today);
  const hours = view.hourly(today);

  if (!total) {
    return (
      <div>
        <PageHeader title="Insights" subtitle="Understand your productivity patterns" />
        <Empty glyph="◈" title="Use Trackora a little longer to unlock insights" text="Analytics will appear here once active application usage is tracked today." />
      </div>
    );
  }

  const peak = hours.indexOf(Math.max(...hours));
  const longest = merged.reduce((best, e) => (e.seconds > best.seconds ? e : best), merged[0]);
  const switches = Math.max(0, merged.length - 1);
  const yesterdaySwitches = Math.max(0, view.merged(today - 1).length - 1);
  const change = yesterdaySwitches ? Math.round(((switches - yesterdaySwitches) / yesterdaySwitches) * 100) : null;
  const cats = categoryTotals(apps, state.categoryOverrides);

  return (
    <div>
      <PageHeader title="Insights" subtitle="Understand your productivity patterns" />
      <div className="td-chips td-chips--4">
        <div className="td-card td-insight">
          <span>Most used app today</span>
          <strong><AppIcon app={apps[0].app} size={24} />{APPS[apps[0].app].name}</strong>
          <small>{fmtDuration(apps[0].seconds)} ({pct(apps[0].seconds, total)}% of screen time)</small>
        </div>
        <div className="td-card td-insight">
          <span>Peak activity hour</span>
          <strong>{hourLabel(peak)} - {hourLabel(peak + 1)}</strong>
          <small>{fmtDuration(hours[peak])} active</small>
        </div>
        <div className="td-card td-insight">
          <span>Longest session</span>
          <strong><AppIcon app={longest.app} size={24} />{APPS[longest.app].name}</strong>
          <small>Duration: {fmtDuration(longest.seconds)}</small>
        </div>
        <div className="td-card td-insight">
          <span>App switches</span>
          <strong>{switches} switches</strong>
          <small className={change === null ? "" : change <= 0 ? "is-good" : "is-warn"}>
            {change === null ? "No activity yesterday" : change === 0 ? "Same switches as yesterday" : `${change < 0 ? "↓" : "↑"} ${Math.abs(change)}% from yesterday`}
          </small>
        </div>
      </div>

      <div className="td-insights__row">
        <section className="td-card td-dist">
          <p className="td-label">Usage distribution</p>
          <p className="td-card__sub">Top applications by usage time</p>
          <ul>
            {apps.slice(0, 5).map((row) => (
              <li key={row.app}>
                <span>{APPS[row.app].name}</span>
                <span className="td-bar td-bar--thick"><i style={{ width: `${Math.max(1.5, pct(row.seconds, total))}%` }} /></span>
                <b>{fmtDuration(row.seconds)} ({pct(row.seconds, total)}%)</b>
              </li>
            ))}
          </ul>
        </section>
        <section className="td-card td-hourly">
          <p className="td-label">Activity by hour</p>
          <p className="td-card__sub">Screen time breakdown across 24 hours</p>
          <BarChart
            label="Screen time per hour today"
            values={hours}
            max={3600}
            xLabels={hourAxis}
            highlight={peak}
            tooltip={(h) => ({ title: `${hourLabel(h)} – ${hourLabel(h + 1)}`, value: hours[h] ? fmtDuration(hours[h]) : "No activity" })}
            height={178}
            variant="pill"
          />
        </section>
      </div>

      <section className="td-card td-summary">
        <p className="td-label">Productivity summary</p>
        <p className="td-card__sub">Key productivity indicators and focus periods</p>
        <dl>
          <div><dd>{merged.length}</dd><dt>Total sessions</dt></div>
          <div><dd>{fmtDuration(total / merged.length)}</dd><dt>Avg session length</dt></div>
          <div><dd>{APPS[apps[0].app].name}</dd><dt>Most active app</dt></div>
          <div><dd>{(total / 3600).toFixed(1)}h</dd><dt>Active hours</dt></div>
          <div><dd>{fmtDuration(longest.seconds)}</dd><dt>Longest focus</dt></div>
        </dl>
      </section>

      <p className="td-label td-label--section">App category breakdown</p>
      <div className="td-catcards">
        {cats.map((c) => (
          <div key={c.category} className="td-card td-catcard">
            <span><CategoryIcon category={c.category} size={18} />{c.category.toUpperCase()}</span>
            <strong>{fmtDuration(c.seconds)}</strong>
            <small>{pct(c.seconds, total)}% of screen time</small>
            <span className="td-bar"><i style={{ width: `${pct(c.seconds, total)}%`, background: CATEGORY_COLORS[c.category] }} /></span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Reports */

const toInput = (index: number) => {
  const { y, m, d } = dateOf(index);
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};
const fromInput = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  return indexOf(y, m - 1, d);
};

function download(name: string, type: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Reports() {
  const { state, dispatch, view, toast } = useDemo();
  const { range } = state.reports;
  const [from, to] = range === "today" ? [TODAY_INDEX, TODAY_INDEX]
    : range === "yesterday" ? [TODAY_INDEX - 1, TODAY_INDEX - 1]
      : range === "7" ? [TODAY_INDEX - 6, TODAY_INDEX]
        : range === "30" ? [TODAY_INDEX - 29, TODAY_INDEX]
          : [state.reports.from, state.reports.to];
  const single = from === to;
  const days = to - from + 1;
  const total = view.rangeTotal(from, to);
  const sessions = view.rangeSessionCount(from, to);
  const apps = view.appTotals(from, to);
  const cats = categoryTotals(apps, state.categoryOverrides);

  const chart = useMemo(() => {
    if (single) {
      const values = view.hourly(from);
      return {
        values, max: 3600, ticks: ["60m", "40m", "20m", "0m"], highlight: values.indexOf(Math.max(...values)),
        xLabels: hourAxis,
        tooltip: (h: number) => ({ title: `${hourLabel(h)} – ${hourLabel(h + 1)}`, value: values[h] ? fmtDuration(values[h]) : "No activity" }),
      };
    }
    const values = view.dayTotals(from, to);
    const topHours = Math.max(3, Math.ceil(Math.max(...values) / 3600 / 3) * 3);
    const step = Math.ceil(values.length / 10);
    return {
      values, max: topHours * 3600, ticks: [3, 2, 1, 0].map((k) => `${(topHours / 3) * k}h`), highlight: values.indexOf(Math.max(...values)),
      xLabels: values.map((_, i) => (i % step === 0 || i === values.length - 1 ? fmtDayMonth(from + i) : null)),
      tooltip: (i: number) => ({ title: `${WEEKDAYS[dateOf(from + i).weekday]}, ${fmtShortDate(from + i)}`, value: values[i] ? fmtDuration(values[i]) : "No activity" }),
    };
  }, [single, view, from, to]);

  const dayTotals = view.dayTotals(from, to);
  const peakDay = from + dayTotals.indexOf(Math.max(...dayTotals));
  const peakDate = dateOf(peakDay);

  const exportFile = (kind: "csv" | "json") => {
    const rows = exportRows(view, from, to);
    if (!rows.length) {
      toast({ title: "Nothing to export", message: "There is no sample activity in this range." });
      return;
    }
    if (kind === "csv") {
      const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
      const body = ["date,app,window_title,start,end,duration_seconds", ...rows.map((r) => [r.date, r.app, r.window_title, r.start, r.end, r.duration_seconds].map(esc).join(","))].join("\n");
      download("trackora_report_sample.csv", "text/csv", body);
    } else {
      download("trackora_sessions_sample.json", "application/json", JSON.stringify({ format: "trackora-sessions", version: 1, sample: true, sessions: rows }, null, 2));
    }
    toast({ title: "Export complete", message: `Exported ${rows.length.toLocaleString("en-US")} sample sessions.` });
  };

  const setRange = (value: ReportRange) => dispatch({ type: "reports", patch: { range: value } });

  return (
    <div>
      <PageHeader title="Reports" subtitle="Analyze and export your activity history" />
      <div className="td-filterrow">
        <Pills label="Report range" options={[["today", "Today"], ["yesterday", "Yesterday"], ["7", "Last 7 Days"], ["30", "Last 30 Days"], ["custom", "Custom Range"]]} value={range} onChange={setRange} />
        {range === "custom" ? (
          <div className="td-custom">
            <label>Start Date:<input type="date" value={toInput(from)} min={toInput(0)} max={toInput(to)} onChange={(e) => e.target.value && dispatch({ type: "reports", patch: { from: Math.max(0, Math.min(fromInput(e.target.value), to)) } })} /></label>
            <label>End Date:<input type="date" value={toInput(to)} min={toInput(from)} max={toInput(TODAY_INDEX)} onChange={(e) => e.target.value && dispatch({ type: "reports", patch: { to: Math.min(TODAY_INDEX, Math.max(fromInput(e.target.value), from)) } })} /></label>
          </div>
        ) : null}
      </div>

      {total ? (
        <>
          <div className="td-reports">
            <section className="td-card td-trend">
              <p className="td-label">Usage trend</p>
              <p className="td-card__sub">{single ? `Hourly activity on ${fmtLongDate(from)}` : "Daily activity across selected range"}</p>
              <BarChart key={`${from}-${to}`} label={single ? "Screen time per hour" : "Screen time per day"} values={chart.values} max={chart.max} yTicks={chart.ticks} xLabels={chart.xLabels} highlight={chart.highlight} tooltip={chart.tooltip} height={300} />
            </section>
            <div className="td-reports__side">
              <div className="td-card td-statcard"><span>Total screen time</span><strong>{fmtDuration(total)}</strong><small>across {days} {days === 1 ? "day" : "days"}</small></div>
              <div className="td-card td-statcard"><span>Total sessions</span><strong>{sessions.toLocaleString("en-US")}</strong><small>avg {fmtDuration(total / sessions)} per session</small></div>
              <div className="td-card td-statcard"><span>Most used app</span><strong>{APPS[apps[0].app].name}</strong><small>{fmtDuration(apps[0].seconds)}</small></div>
              <div className="td-card td-statcard"><span>Most active day</span><strong>{WEEKDAYS[peakDate.weekday]}, {MONTHS[peakDate.m]} {peakDate.d}</strong><small>{fmtDuration(view.dayTotal(peakDay))}</small></div>
              <div className="td-card td-statcard td-export">
                <span>Export report</span>
                <small>Download this range as sample data</small>
                <button type="button" className="td-btn td-btn--primary" onClick={() => exportFile("csv")}>⬇ Export CSV</button>
                <button type="button" className="td-btn td-btn--primary" onClick={() => exportFile("json")}>⬇ Export JSON</button>
              </div>
            </div>
          </div>
          <div className="td-reports__bottom">
            <section className="td-card td-table">
              <p className="td-label">Top applications</p>
              <p className="td-card__sub">Sorted by usage time</p>
              <table>
                <thead><tr><th>App</th><th>Duration</th><th><span className="td-sr">Share</span></th></tr></thead>
                <tbody>
                  {apps.slice(0, 8).map((row) => (
                    <tr key={row.app}>
                      <td><AppIcon app={row.app} size={22} />{APPS[row.app].name}</td>
                      <td>{fmtDuration(row.seconds)}</td>
                      <td className="is-accent">{pct(row.seconds, total)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section className="td-card td-cats">
              <p className="td-label">Category breakdown</p>
              <p className="td-card__sub">Usage by application category</p>
              <ul>
                {cats.map((c) => (
                  <li key={c.category}>
                    <CategoryIcon category={c.category} size={18} />
                    <span>{c.category}</span>
                    <b>{fmtDuration(c.seconds)}</b>
                    <em>{pct(c.seconds, total)}%</em>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      ) : (
        <Empty glyph="◷" title="No activity data for this period" text="Try selecting a different date range" />
      )}
    </div>
  );
}
