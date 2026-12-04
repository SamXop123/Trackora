"use client";
import Image from "next/image";
import { ComponentType, KeyboardEvent, memo, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Applications, Insights, Reports } from "./PagesAnalysis";
import { CalendarPage, Dashboard, Timeline } from "./PagesMain";
import { SettingsPage } from "./SettingsPage";
import { DemoProvider, isDirty, Page, useDemo } from "./store";
import { NavIcon } from "./ui";

type Toast = { title: string; message: string };

const NAV: { page: Page; label: string }[] = [
  { page: "dashboard", label: "Dashboard" },
  { page: "timeline", label: "Timeline" },
  { page: "calendar", label: "Calendar" },
  { page: "applications", label: "Applications" },
  { page: "insights", label: "Insights" },
  { page: "reports", label: "Reports" },
];

const PAGES: Record<Page, ComponentType> = {
  dashboard: Dashboard,
  timeline: Timeline,
  calendar: CalendarPage,
  applications: Applications,
  insights: Insights,
  reports: Reports,
  settings: SettingsPage,
};

const TITLES: Record<Page, string> = {
  dashboard: "Dashboard", timeline: "Timeline", calendar: "Calendar", applications: "Applications",
  insights: "Insights", reports: "Reports", settings: "Settings",
};

const HINT_KEY = "trackora-demo-hint-dismissed";
const noopSubscribe = () => () => {};
function readHintSeen() {
  try { return window.localStorage.getItem(HINT_KEY) !== null; } catch { return false; }
}

const Sidebar = memo(function Sidebar({ page, onNavigate }: { page: Page; onNavigate: (page: Page) => void }) {
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>(".td-nav")];
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    const delta = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
    items[(index + delta + items.length) % items.length].focus();
  };

  const item = (target: Page, label: string) => (
    <button key={target} type="button" className={`td-nav ${page === target ? "is-active" : ""}`} aria-current={page === target ? "page" : undefined} onClick={() => onNavigate(target)} title={label}>
      <NavIcon name={target} />
      <span>{label}</span>
    </button>
  );

  return (
    <nav className="td-side" aria-label="Trackora preview navigation" onKeyDown={onKeyDown}>
      <div className="td-side__brand">
        <Image src="/trackora_logo.png" alt="" width={30} height={30} />
        <strong>Trackora</strong>
      </div>
      <div className="td-side__nav">{NAV.map(({ page: target, label }) => item(target, label))}</div>
      <div className="td-side__quote" aria-hidden="true">
        <span>❝</span>
        <p>Focus is the foundation of meaningful progress.</p>
        <i />
      </div>
      <div className="td-side__bottom">{item("settings", "Settings")}</div>
    </nav>
  );
});

function DemoShell({ toast, clearToast }: { toast: (Toast & { id: number }) | null; clearToast: () => void }) {
  const { state, dispatch, toast: showToast } = useDemo();
  const mainRef = useRef<HTMLDivElement>(null);
  const [hintClosed, setHintClosed] = useState(false);
  const seenHint = useSyncExternalStore(noopSubscribe, readHintSeen, () => true);
  const hint = !hintClosed && !seenHint;
  const page = state.page;
  const Current = PAGES[page];
  const dirty = isDirty(state);

  const dismissHint = useCallback(() => {
    setHintClosed(true);
    try { window.localStorage.setItem(HINT_KEY, "1"); } catch { /* storage unavailable */ }
  }, []);

  const navigate = useCallback((target: Page) => {
    dispatch({ type: "navigate", page: target });
    dismissHint();
  }, [dispatch, dismissHint]);

  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [page, state.apps.detail]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(clearToast, 2800);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  const until = state.settings.pause?.until;
  useEffect(() => {
    if (!until) return;
    const timer = window.setTimeout(() => {
      dispatch({ type: "settings", patch: { pause: null } });
      showToast({ title: "Tracking resumed", message: "The pause timer has ended." });
    }, Math.max(0, until - Date.now()));
    return () => window.clearTimeout(timer);
  }, [until, dispatch, showToast]);

  return (
    <div className="td">
      <div className="td-meta">
        <span className="td-meta__badge"><i aria-hidden="true" />Interactive preview</span>
        <span className="td-meta__note">Sample data only. Nothing is read from your computer.</span>
        <button type="button" className="td-reset" disabled={!dirty} onClick={() => { dispatch({ type: "reset" }); showToast({ title: "Preview reset", message: "Everything is back to the original sample data." }); }}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v2.8h2.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Reset demo
        </button>
      </div>

      <div className="td-window" role="region" aria-label="Interactive Trackora preview">
        <div className="td-titlebar">
          <span className="td-titlebar__title"><Image src="/trackora_logo.png" alt="" width={14} height={14} />Trackora — {TITLES[page]}</span>
          <span className="td-titlebar__controls" aria-hidden="true"><i /><i /><i /></span>
        </div>
        <div className="td-body">
          <Sidebar page={page} onNavigate={navigate} />
          <div ref={mainRef} className="td-main">
            <div key={page} className="td-page">
              <Current />
            </div>
          </div>
          {toast ? (
            <div key={toast.id} className="td-toast" role="status">
              <strong>{toast.title}</strong>
              <span>{toast.message}</span>
            </div>
          ) : null}
          {hint ? (
            <div className="td-hint" role="note">
              <strong>This is a working preview</strong>
              <span>Use the sidebar to open any page, then click charts, sessions and dates to inspect them.</span>
              <button type="button" onClick={dismissHint}>Got it</button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="td-cta">
        <p><strong>Ready for your own day?</strong> The desktop app records it automatically and keeps it on your computer.</p>
        <a className="btn btn--secondary btn--sm" href="#download">
          <span>Download Trackora</span>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v8M4.8 7.8 8 11l3.2-3.2M3.5 13h9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </a>
      </div>
    </div>
  );
}

export default function TrackoraDemo() {
  const [toast, setToast] = useState<(Toast & { id: number }) | null>(null);
  const showToast = useCallback((next: Toast) => setToast({ ...next, id: Date.now() }), []);
  const clearToast = useCallback(() => setToast(null), []);
  return (
    <DemoProvider toast={showToast}>
      <DemoShell toast={toast} clearToast={clearToast} />
    </DemoProvider>
  );
}
