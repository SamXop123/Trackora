"use client";
import { CSSProperties, KeyboardEvent, useRef, useState } from "react";

type Session = {
  id: string;
  app: string;
  start: string;
  end: string;
  duration: string;
  detail: string;
  category: string;
  startMinute: number;
  endMinute: number;
};

type Lane = { app: string; color: string; glyph: string };

const DAY_START = 8 * 60;
const DAY_END = 19 * 60;
const NOW_MINUTE = 18 * 60 + 32;

const LANES: Lane[] = [
  { app: "VS Code", color: "#3b7bff", glyph: "</>" },
  { app: "Brave", color: "#fb6a3c", glyph: "B" },
  { app: "Terminal", color: "#9aa5b4", glyph: ">_" },
  { app: "Spotify", color: "#3fcf7a", glyph: "S" },
  { app: "Discord", color: "#8c7cff", glyph: "D" },
];

const m = (h: number, min: number) => h * 60 + min;

const SESSIONS: Session[] = [
  { id: "code-am", app: "VS Code", start: "09:02", end: "10:48", duration: "1h 46m", detail: "Focused development work", category: "Development", startMinute: m(9, 2), endMinute: m(10, 48) },
  { id: "research", app: "Brave", start: "10:48", end: "11:26", duration: "38m", detail: "Documentation and research", category: "Browser", startMinute: m(10, 48), endMinute: m(11, 26) },
  { id: "terminal", app: "Terminal", start: "11:31", end: "11:55", duration: "24m", detail: "Build and system activity", category: "Development", startMinute: m(11, 31), endMinute: m(11, 55) },
  { id: "music", app: "Spotify", start: "12:58", end: "13:50", duration: "52m", detail: "Music during a lunch reset", category: "Music", startMinute: m(12, 58), endMinute: m(13, 50) },
  { id: "research-pm", app: "Brave", start: "14:10", end: "14:36", duration: "26m", detail: "Reference material", category: "Browser", startMinute: m(14, 10), endMinute: m(14, 36) },
  { id: "terminal-pm", app: "Terminal", start: "14:40", end: "15:12", duration: "32m", detail: "Running the test suite", category: "Development", startMinute: m(14, 40), endMinute: m(15, 12) },
  { id: "code-pm", app: "VS Code", start: "15:20", end: "17:23", duration: "2h 03m", detail: "Longest focus block of the day", category: "Development", startMinute: m(15, 20), endMinute: m(17, 23) },
  { id: "discord", app: "Discord", start: "17:45", end: "18:16", duration: "31m", detail: "Communication and review", category: "Communication", startMinute: m(17, 45), endMinute: m(18, 16) },
];

const HOURS = Array.from({ length: DAY_END / 60 - DAY_START / 60 + 1 }, (_, index) => index + DAY_START / 60);
const TOTAL = DAY_END - DAY_START;
const pct = (minute: number) => `${((minute - DAY_START) / TOTAL) * 100}%`;
const laneOf = (app: string) => LANES.findIndex((lane) => lane.app === app);

function formatMinutes(total: number) {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return hours ? `${hours}h ${String(minutes).padStart(2, "0")}m` : `${minutes}m`;
}

const LANE_TOTALS = LANES.map((lane) =>
  SESSIONS.filter((session) => session.app === lane.app).reduce((sum, session) => sum + session.endMinute - session.startMinute, 0),
);
const OBSERVED = LANE_TOTALS.reduce((a, b) => a + b, 0);

export default function DayTimeline() {
  const [pinnedId, setPinnedId] = useState("code-pm");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const activeId = previewId ?? pinnedId;
  const active = SESSIONS.find((session) => session.id === activeId) ?? SESSIONS[0];
  const activeIndex = SESSIONS.indexOf(active);
  const lane = LANES[laneOf(active.app)];
  const share = Math.round(((active.endMinute - active.startMinute) / OBSERVED) * 100);

  const select = (index: number) => {
    const next = SESSIONS[(index + SESSIONS.length) % SESSIONS.length];
    setPinnedId(next.id);
    setPreviewId(null);
    return next;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const target = index + (event.key === "ArrowRight" ? 1 : -1);
    select(target);
    buttons.current[(target + SESSIONS.length) % SESSIONS.length]?.focus();
  };

  return (
    <div className="tl" style={{ "--active": lane.color } as CSSProperties}>
      <div className="tl__top">
        <div className="tl__date">
          <span>Illustrative day</span>
          <strong>Tuesday, June 16</strong>
        </div>
        <dl className="tl__stats">
          <div><dt>Observed</dt><dd>{formatMinutes(OBSERVED)}</dd></div>
          <div><dt>Sessions</dt><dd>{SESSIONS.length}</dd></div>
          <div><dt>Longest focus</dt><dd className="is-accent">2h 03m</dd></div>
        </dl>
      </div>

      <div className="tl__scroll" tabIndex={0} aria-label="Timeline of an illustrative day. Scroll horizontally on small screens.">
        <div className="tl__chart">
          <div className="tl__labels">
            <div className="tl__corner">Application</div>
            {LANES.map((item, index) => (
              <div key={item.app} className={`tl__label ${item.app === active.app ? "is-active" : ""}`} style={{ "--app": item.color } as CSSProperties}>
                <span className="tl__glyph" aria-hidden="true">{item.glyph}</span>
                <strong>{item.app}</strong>
                <small>{formatMinutes(LANE_TOTALS[index])}</small>
              </div>
            ))}
          </div>

          <div className="tl__plot">
            <div className="tl__axis" aria-hidden="true">
              {HOURS.map((hour) => (
                <span key={hour} style={{ left: pct(hour * 60) }}>{String(hour).padStart(2, "0")}:00</span>
              ))}
            </div>
            <div className="tl__rows" aria-hidden="true">
              {LANES.map((item) => <i key={item.app} />)}
            </div>
            <div className="tl__grid" aria-hidden="true">
              {HOURS.map((hour) => <i key={hour} style={{ left: pct(hour * 60) }} />)}
            </div>
            <div className="tl__future" style={{ left: pct(NOW_MINUTE) }} aria-hidden="true" />
            <div className="tl__now" style={{ left: pct(NOW_MINUTE) }} aria-hidden="true"><span>18:32</span></div>
            <div
              className="tl__guide"
              style={{ left: pct(active.startMinute), width: `calc(${pct(active.endMinute)} - ${pct(active.startMinute)})` }}
              aria-hidden="true"
            />

            <div className="tl__sessions" onMouseLeave={() => setPreviewId(null)}>
              {SESSIONS.map((session, index) => {
                const laneIndex = laneOf(session.app);
                const color = LANES[laneIndex].color;
                const minutes = session.endMinute - session.startMinute;
                return (
                  <button
                    key={session.id}
                    ref={(node) => { buttons.current[index] = node; }}
                    type="button"
                    className={`tl__session ${session.id === activeId ? "is-active" : ""} ${session.id === pinnedId ? "is-pinned" : ""} ${minutes < 40 ? "is-narrow" : ""}`}
                    style={{
                      left: pct(session.startMinute),
                      width: `calc(${pct(session.endMinute)} - ${pct(session.startMinute)})`,
                      "--lane": laneIndex,
                      "--app": color,
                    } as CSSProperties}
                    aria-pressed={session.id === pinnedId}
                    aria-label={`${session.app}, ${session.start} to ${session.end}, ${session.duration}. ${session.detail}`}
                    onMouseEnter={() => setPreviewId(session.id)}
                    onFocus={() => setPreviewId(session.id)}
                    onBlur={() => setPreviewId(null)}
                    onClick={() => select(index)}
                    onKeyDown={(event) => onKeyDown(event, index)}
                  >
                    <b>{session.duration}</b>
                    <small>{session.start}</small>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="tl__inspector" aria-live="polite">
        <div className="tl__inspect-app">
          <span className="tl__glyph tl__glyph--lg" style={{ "--app": lane.color } as CSSProperties} aria-hidden="true">{lane.glyph}</span>
          <div>
            <strong>{active.app}</strong>
            <span>{active.detail}</span>
          </div>
        </div>
        <dl className="tl__inspect-facts">
          <div><dt>Time</dt><dd>{active.start} → {active.end}</dd></div>
          <div><dt>Category</dt><dd>{active.category}</dd></div>
          <div><dt>Share of day</dt><dd>{share}%</dd></div>
        </dl>
        <div className="tl__inspect-duration">
          <span>Duration</span>
          <strong>{active.duration}</strong>
        </div>
        <div className="tl__inspect-nav">
          <button type="button" aria-label="Previous session" onClick={() => select(activeIndex - 1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <span>{activeIndex + 1} / {SESSIONS.length}</span>
          <button type="button" aria-label="Next session" onClick={() => select(activeIndex + 1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
}
