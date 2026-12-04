/*
 * Deterministic sample data for the in-browser Trackora preview.
 *
 * Every page of the demo reads from this one dataset, so the Dashboard, Timeline,
 * Calendar, Applications, Insights and Reports always agree with each other.
 * Nothing here reads from the visitor's computer.
 */

export type AppId = "vscode" | "chrome" | "terminal" | "brave" | "whatsapp" | "edge" | "obsidian" | "fifa23" | "trackora";
export type Category = "Development" | "Browsers" | "Communication" | "Utilities" | "Music" | "System" | "Other";

export type AppInfo = { id: AppId; name: string; category: Category; icon: string; titles: string[] };

export const APPS: Record<AppId, AppInfo> = {
  vscode: {
    id: "vscode", name: "VS Code", category: "Development", icon: "/demo/apps/vscode.png",
    titles: [
      "dashboard.py - Trackora - Visual Studio Code",
      "sqlite.py - Trackora - Visual Studio Code",
      "timeline.py - Trackora - Visual Studio Code",
      "tracking_service.py - Trackora - Visual Studio Code",
      "page.tsx - landing - Visual Studio Code",
      "README.md - Trackora - Visual Studio Code",
    ],
  },
  chrome: {
    id: "chrome", name: "Chrome", category: "Browsers", icon: "/demo/apps/chrome.png",
    titles: [
      "Qt for Python documentation - Google Chrome",
      "Pull requests · SamXop123/Trackora - Google Chrome",
      "Stack Overflow - Google Chrome",
      "MDN Web Docs - Google Chrome",
      "YouTube - Google Chrome",
      "Gmail - Inbox - Google Chrome",
    ],
  },
  terminal: {
    id: "terminal", name: "Terminal", category: "Development", icon: "/demo/apps/terminal.png",
    titles: ["PowerShell - npm run dev", "PowerShell - python -m trackora", "PowerShell - git status", "PowerShell - pytest tests"],
  },
  brave: {
    id: "brave", name: "Brave", category: "Browsers", icon: "/demo/apps/brave.png",
    titles: ["GitHub - Brave", "Reddit - Brave", "Hacker News - Brave", "PySide6 examples - Brave"],
  },
  whatsapp: {
    id: "whatsapp", name: "WhatsApp", category: "Communication", icon: "/demo/apps/whatsapp.png",
    titles: ["WhatsApp"],
  },
  edge: {
    id: "edge", name: "Microsoft Edge", category: "Browsers", icon: "/demo/apps/edge.png",
    titles: ["Microsoft Teams - Microsoft Edge", "Outlook - Microsoft Edge", "SharePoint - Microsoft Edge"],
  },
  obsidian: {
    id: "obsidian", name: "Obsidian", category: "Utilities", icon: "/demo/apps/obsidian.png",
    titles: ["Daily note - Obsidian", "Trackora roadmap - Obsidian", "Reading list - Obsidian"],
  },
  fifa23: {
    id: "fifa23", name: "Fifa23", category: "Other", icon: "/demo/apps/fifa23.png",
    titles: ["FIFA 23"],
  },
  trackora: {
    id: "trackora", name: "Trackora", category: "Development", icon: "/trackora_logo.png",
    titles: ["Trackora"],
  },
};

export const APP_IDS = Object.keys(APPS) as AppId[];

/* Category colours match trackora/gui/pages/dashboard.py. */
export const CATEGORY_COLORS: Record<Category, string> = {
  Development: "#3b82f6",
  Browsers: "#34d399",
  Communication: "#ec4899",
  Utilities: "#eab308",
  Music: "#a855f7",
  System: "#8b9bb4",
  Other: "#8b9bb4",
};
export const CATEGORIES: Category[] = ["Development", "Browsers", "Communication", "Utilities", "Music", "System", "Other"];

/** start and end are seconds since local midnight. */
export type Session = { id: string; app: AppId; title: string; start: number; end: number };
export type TimelineEntry = Session & { seconds: number; parts: number };

/* ---------------------------------------------------------------- calendar */

export const HISTORY_DAYS = 120;
export const TODAY_INDEX = HISTORY_DAYS - 1;
const TODAY_UTC = Date.UTC(2026, 10, 26); // Thursday, November 26, 2026
export const NOW_SECONDS = 17 * 3600 + 48 * 60 + 12; // 5:48 PM, the demo's "now"
export const ACTIVE_SESSION_SECONDS = 45; // the live Trackora session at "now"

const DAY_MS = 86_400_000;
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export type DayDate = { y: number; m: number; d: number; weekday: number };

export function dateOf(index: number): DayDate {
  const dt = new Date(TODAY_UTC - (TODAY_INDEX - index) * DAY_MS);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate(), weekday: (dt.getUTCDay() + 6) % 7 };
}

export function indexOf(y: number, m: number, d: number) {
  return Math.round((Date.UTC(y, m, d) - TODAY_UTC) / DAY_MS) + TODAY_INDEX;
}

/* ------------------------------------------------------------- generation */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Profile = Partial<Record<AppId, number>>;
const WORK: Profile = { vscode: 32, chrome: 20, terminal: 16, brave: 6, whatsapp: 8, edge: 8, obsidian: 6, trackora: 2 };
const EVENING: Profile = { chrome: 30, fifa23: 26, whatsapp: 18, vscode: 12, brave: 10, obsidian: 4 };
const WEEKEND: Profile = { chrome: 28, brave: 18, obsidian: 14, whatsapp: 16, vscode: 16, edge: 4, trackora: 1 };
const LEISURE: Profile = { fifa23: 38, chrome: 26, whatsapp: 18, brave: 14, trackora: 1 };

/* Session length ranges in minutes. */
const DURATION: Record<AppId, [number, number]> = {
  vscode: [6, 52], chrome: [3, 26], terminal: [1, 8], brave: [2, 15], whatsapp: [1, 6],
  edge: [3, 16], obsidian: [2, 13], fifa23: [16, 52], trackora: [1, 3],
};

function pick(profile: Profile, rng: () => number): AppId {
  const entries = Object.entries(profile) as [AppId, number][];
  let roll = rng() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [app, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return app;
  }
  return entries[0][0];
}

function generateDay(index: number): Session[] {
  const rng = mulberry32(index * 7919 + 101);
  const { weekday } = dateOf(index);
  const weekend = weekday >= 5;
  const isToday = index === TODAY_INDEX;
  if (!isToday && rng() < (weekend ? 0.14 : 0.05)) return [];

  const blocks: [number, number, Profile][] = [];
  if (!weekend) {
    const mStart = 8 * 3600 + 40 * 60 + rng() * 3600;
    const mEnd = 12 * 3600 + 30 * 60 + rng() * 45 * 60;
    blocks.push([mStart, mEnd, WORK]);
    const aStart = mEnd + 35 * 60 + rng() * 35 * 60;
    blocks.push([aStart, 17 * 3600 + 20 * 60 + rng() * 100 * 60, WORK]);
    if (rng() < 0.55) {
      const eStart = 20 * 3600 + 20 * 60 + rng() * 3600;
      blocks.push([eStart, Math.min(eStart + 3600 + rng() * 7200, 23 * 3600 + 50 * 60), EVENING]);
    }
  } else {
    if (rng() < 0.8) {
      const s = 10 * 3600 + 15 * 60 + rng() * 75 * 60;
      blocks.push([s, s + 80 * 60 + rng() * 110 * 60, WEEKEND]);
    }
    if (rng() < 0.75) {
      const s = 18 * 3600 + 45 * 60 + rng() * 90 * 60;
      blocks.push([s, Math.min(s + 70 * 60 + rng() * 140 * 60, 23 * 3600 + 50 * 60), LEISURE]);
    }
  }

  const limit = isToday ? NOW_SECONDS - ACTIVE_SESSION_SECONDS - 25 : 24 * 3600;
  const sessions: Session[] = [];
  for (const [blockStart, blockEnd, profile] of blocks) {
    const end = Math.min(blockEnd, limit);
    let t = blockStart;
    let previous: AppId | null = null;
    while (t < end - 60) {
      let app = pick(profile, rng);
      if (app === previous && rng() < 0.65) app = pick(profile, rng);
      const [min, max] = DURATION[app];
      const length = (min + rng() * (max - min)) * 60 + Math.floor(rng() * 60);
      const start = Math.round(t);
      const stop = Math.round(Math.min(t + length, end));
      const titles = APPS[app].titles;
      sessions.push({ id: `${index}:${sessions.length}`, app, title: titles[Math.floor(rng() * titles.length)], start, end: stop });
      const r = rng();
      t = stop + (r < 0.62 ? rng() * 25 : r < 0.9 ? 30 + rng() * 150 : 300 + rng() * 600);
      previous = app;
    }
  }
  if (isToday) {
    sessions.push({ id: `${index}:${sessions.length}`, app: "trackora", title: "Trackora", start: NOW_SECONDS - ACTIVE_SESSION_SECONDS, end: NOW_SECONDS });
  }
  return sessions;
}

const ALL_SESSIONS: Session[][] = Array.from({ length: HISTORY_DAYS }, (_, index) => generateDay(index));

/* --------------------------------------------------------------- data view */

export type DataMode = "full" | "today-cleared" | "wiped";

export type AppTotal = { app: AppId; seconds: number; sessions: number; longest: number; lastDay: number; lastEnd: number };
export type TitleTotal = { title: string; seconds: number; count: number };

const dur = (s: Session) => s.end - s.start;

/** A read-only, memoised view of the sample data for one demo data mode. */
export class DataView {
  private cache = new Map<string, unknown>();
  constructor(readonly mode: DataMode) {}

  private memo<T>(key: string, compute: () => T): T {
    if (!this.cache.has(key)) this.cache.set(key, compute());
    return this.cache.get(key) as T;
  }

  sessions(index: number): Session[] {
    if (index < 0 || index > TODAY_INDEX || this.mode === "wiped") return [];
    if (this.mode === "today-cleared" && index === TODAY_INDEX) return [];
    return ALL_SESSIONS[index];
  }

  dayTotal(index: number) {
    return this.memo(`total:${index}`, () => this.sessions(index).reduce((sum, s) => sum + dur(s), 0));
  }

  dayTotals(from: number, to: number) {
    const totals: number[] = [];
    for (let i = from; i <= to; i += 1) totals.push(this.dayTotal(i));
    return totals;
  }

  rangeTotal(from: number, to: number) {
    return this.dayTotals(from, to).reduce((a, b) => a + b, 0);
  }

  rangeSessionCount(from: number, to: number) {
    let count = 0;
    for (let i = from; i <= to; i += 1) count += this.sessions(i).length;
    return count;
  }

  appTotals(from: number, to: number): AppTotal[] {
    return this.memo(`apps:${from}:${to}`, () => {
      const map = new Map<AppId, AppTotal>();
      for (let i = from; i <= to; i += 1) {
        for (const s of this.sessions(i)) {
          const row = map.get(s.app) ?? { app: s.app, seconds: 0, sessions: 0, longest: 0, lastDay: i, lastEnd: s.end };
          row.seconds += dur(s);
          row.sessions += 1;
          row.longest = Math.max(row.longest, dur(s));
          if (i > row.lastDay || (i === row.lastDay && s.end >= row.lastEnd)) {
            row.lastDay = i;
            row.lastEnd = s.end;
          }
          map.set(s.app, row);
        }
      }
      return [...map.values()].sort((a, b) => b.seconds - a.seconds);
    });
  }

  hourly(index: number, app?: AppId) {
    return this.memo(`hourly:${index}:${app ?? "*"}`, () => {
      const hours = new Array<number>(24).fill(0);
      for (const s of this.sessions(index)) {
        if (app && s.app !== app) continue;
        for (let h = Math.floor(s.start / 3600); h <= Math.floor((s.end - 1) / 3600) && h < 24; h += 1) {
          hours[h] += Math.max(0, Math.min(s.end, (h + 1) * 3600) - Math.max(s.start, h * 3600));
        }
      }
      return hours;
    });
  }

  rangeHourly(from: number, to: number, app?: AppId) {
    const hours = new Array<number>(24).fill(0);
    for (let i = from; i <= to; i += 1) this.hourly(i, app).forEach((value, h) => { hours[h] += value; });
    return hours;
  }

  appDaily(app: AppId, from: number, to: number) {
    const days: number[] = [];
    for (let i = from; i <= to; i += 1) days.push(this.sessions(i).filter((s) => s.app === app).reduce((sum, s) => sum + dur(s), 0));
    return days;
  }

  appTitles(app: AppId, from: number, to: number): TitleTotal[] {
    const map = new Map<string, TitleTotal>();
    for (let i = from; i <= to; i += 1) {
      for (const s of this.sessions(i)) {
        if (s.app !== app) continue;
        const row = map.get(s.title) ?? { title: s.title, seconds: 0, count: 0 };
        row.seconds += dur(s);
        row.count += 1;
        map.set(s.title, row);
      }
    }
    return [...map.values()].sort((a, b) => b.seconds - a.seconds);
  }

  /** Consecutive sessions of the same app merged, as the Timeline does when "Detailed Sessions" is off. */
  merged(index: number): TimelineEntry[] {
    return this.memo(`merged:${index}`, () => {
      const out: TimelineEntry[] = [];
      for (const s of this.sessions(index)) {
        const last = out[out.length - 1];
        if (last && last.app === s.app) {
          last.end = s.end;
          last.title = s.title;
          last.seconds += dur(s);
          last.parts += 1;
        } else {
          out.push({ ...s, seconds: dur(s), parts: 1 });
        }
      }
      return out;
    });
  }

  detailed(index: number): TimelineEntry[] {
    return this.sessions(index).map((s) => ({ ...s, seconds: dur(s), parts: 1 }));
  }

  longest(index: number): Session | null {
    return this.sessions(index).reduce<Session | null>((best, s) => (!best || dur(s) > dur(best) ? s : best), null);
  }

  totalSessions() {
    return this.memo("allSessions", () => this.rangeSessionCount(0, TODAY_INDEX));
  }

  firstActiveDay() {
    return this.memo("first", () => {
      for (let i = 0; i <= TODAY_INDEX; i += 1) if (this.sessions(i).length) return i;
      return -1;
    });
  }
}

const views = new Map<DataMode, DataView>();
export function getView(mode: DataMode) {
  let view = views.get(mode);
  if (!view) {
    view = new DataView(mode);
    views.set(mode, view);
  }
  return view;
}

export function categoryOf(app: AppId, overrides: Partial<Record<AppId, Category>>) {
  return overrides[app] ?? APPS[app].category;
}

export function categoryTotals(apps: AppTotal[], overrides: Partial<Record<AppId, Category>>) {
  const map = new Map<Category, number>();
  for (const row of apps) {
    const category = categoryOf(row.app, overrides);
    map.set(category, (map.get(category) ?? 0) + row.seconds);
  }
  return [...map.entries()].map(([category, seconds]) => ({ category, seconds })).sort((a, b) => b.seconds - a.seconds);
}

/* -------------------------------------------------------------- formatting */

/** Matches format_duration_compact in the desktop app: "2h 36m", "13m", "45s". */
export function fmtDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return `${total}s`;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export const fmtHours = (seconds: number) => `${(seconds / 3600).toFixed(1)}h`;

export function fmtClock(seconds: number) {
  const h24 = Math.floor(seconds / 3600) % 24;
  const m = Math.floor((seconds % 3600) / 60);
  return `${h24 % 12 || 12}:${String(m).padStart(2, "0")} ${h24 < 12 ? "AM" : "PM"}`;
}

export const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 || h === 24 ? "AM" : "PM"}`;

export function fmtLongDate(index: number) {
  const { y, m, d } = dateOf(index);
  return `${MONTHS[m]} ${String(d).padStart(2, "0")}, ${y}`;
}

export function fmtWeekdayDate(index: number) {
  const { m, d, weekday } = dateOf(index);
  return `${WEEKDAYS[weekday]}, ${MONTHS[m].slice(0, 3)} ${d}`;
}

export function fmtShortDate(index: number) {
  const { m, d } = dateOf(index);
  return `${MONTHS[m].slice(0, 3)} ${d}`;
}

export function fmtDayMonth(index: number) {
  const { m, d } = dateOf(index);
  return `${String(d).padStart(2, "0")}/${String(m + 1).padStart(2, "0")}`;
}

export const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/* ------------------------------------------------------------------ export */

export function exportRows(view: DataView, from: number, to: number) {
  const rows: { date: string; app: string; window_title: string; start: string; end: string; duration_seconds: number }[] = [];
  for (let i = from; i <= to; i += 1) {
    const { y, m, d } = dateOf(i);
    const date = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    for (const s of view.sessions(i)) {
      rows.push({ date, app: APPS[s.app].name, window_title: s.title, start: fmtClock(s.start), end: fmtClock(s.end), duration_seconds: s.end - s.start });
    }
  }
  return rows;
}
