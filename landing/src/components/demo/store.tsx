"use client";
import { createContext, Dispatch, ReactNode, useContext, useMemo, useReducer } from "react";
import { AppId, Category, DataMode, DataView, getView, TODAY_INDEX } from "./data";

export type Page = "dashboard" | "timeline" | "calendar" | "applications" | "insights" | "reports" | "settings";
export type AppRange = "today" | "7" | "30";
export type ReportRange = "today" | "yesterday" | "7" | "30" | "custom";
export type SettingsTab = "General" | "Tracking" | "Data" | "Advanced" | "About";

export type DemoState = {
  page: Page;
  dataMode: DataMode;
  categoryOverrides: Partial<Record<AppId, Category>>;
  dash: { day: number; mode: "day" | "week"; showMore: boolean };
  timeline: { offset: 0 | 1; detailed: boolean; selected: string | null; limit: number };
  calendar: { y: number; m: number; selected: number };
  apps: { range: AppRange; detail: AppId | null };
  reports: { range: ReportRange; from: number; to: number };
  settings: {
    tab: SettingsTab;
    general: { autoTrack: boolean; startMinimized: boolean; notifications: boolean; tray: boolean };
    interval: number;
    autoBackup: boolean;
    pause: { until: number | null; label: string } | null;
    excluded: AppId[];
  };
};

export const INITIAL: DemoState = {
  page: "dashboard",
  dataMode: "full",
  categoryOverrides: {},
  dash: { day: TODAY_INDEX, mode: "day", showMore: false },
  timeline: { offset: 0, detailed: false, selected: null, limit: 14 },
  calendar: { y: 2026, m: 10, selected: TODAY_INDEX },
  apps: { range: "today", detail: null },
  reports: { range: "30", from: TODAY_INDEX - 29, to: TODAY_INDEX },
  settings: {
    tab: "Tracking",
    general: { autoTrack: true, startMinimized: false, notifications: true, tray: true },
    interval: 3,
    autoBackup: true,
    pause: null,
    excluded: [],
  },
};

export type Action =
  | { type: "navigate"; page: Page }
  | { type: "reset" }
  | { type: "dataMode"; mode: DataMode }
  | { type: "category"; app: AppId; category: Category }
  | { type: "dash"; patch: Partial<DemoState["dash"]> }
  | { type: "timeline"; patch: Partial<DemoState["timeline"]> }
  | { type: "calendar"; patch: Partial<DemoState["calendar"]> }
  | { type: "apps"; patch: Partial<DemoState["apps"]> }
  | { type: "reports"; patch: Partial<DemoState["reports"]> }
  | { type: "settings"; patch: Partial<DemoState["settings"]> }
  | { type: "general"; key: keyof DemoState["settings"]["general"]; value: boolean }
  | { type: "exclude"; app: AppId; excluded: boolean };

function reducer(state: DemoState, action: Action): DemoState {
  switch (action.type) {
    case "navigate":
      return state.page === action.page ? state : { ...state, page: action.page };
    case "reset":
      return INITIAL;
    case "dataMode":
      return { ...state, dataMode: action.mode, timeline: { ...state.timeline, selected: null } };
    case "category":
      return { ...state, categoryOverrides: { ...state.categoryOverrides, [action.app]: action.category } };
    case "dash":
    case "timeline":
    case "calendar":
    case "apps":
    case "reports":
    case "settings": {
      const key = action.type;
      return { ...state, [key]: { ...state[key], ...action.patch } };
    }
    case "general":
      return { ...state, settings: { ...state.settings, general: { ...state.settings.general, [action.key]: action.value } } };
    case "exclude": {
      const rest = state.settings.excluded.filter((app) => app !== action.app);
      return { ...state, settings: { ...state.settings, excluded: action.excluded ? [...rest, action.app] : rest } };
    }
  }
}

type Toast = { title: string; message: string };
type Ctx = { state: DemoState; dispatch: Dispatch<Action>; view: DataView; toast: (toast: Toast) => void };

const DemoContext = createContext<Ctx | null>(null);

export function DemoProvider({ children, toast }: { children: ReactNode; toast: (toast: Toast) => void }) {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const view = getView(state.dataMode);
  const value = useMemo(() => ({ state, dispatch, view, toast }), [state, view, toast]);
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used inside DemoProvider");
  return ctx;
}

export const isDirty = (state: DemoState) => state !== INITIAL && JSON.stringify(state) !== JSON.stringify(INITIAL);
