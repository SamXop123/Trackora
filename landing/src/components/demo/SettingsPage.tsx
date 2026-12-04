"use client";
import { KeyboardEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { APP_IDS, APPS, AppId, exportRows, fmtLongDate, TODAY_INDEX } from "./data";
import { SettingsTab, useDemo } from "./store";
import { AppIcon, PageHeader, Toggle } from "./ui";

const TABS: SettingsTab[] = ["General", "Tracking", "Data", "Advanced", "About"];

function ControlRow({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="td-control">
      <div><strong>{title}</strong><span>{text}</span></div>
      {children}
    </div>
  );
}

function KV({ k, children, tone }: { k: string; children: ReactNode; tone?: "good" | "warn" | "mono" }) {
  return (
    <div className="td-kv">
      <dt>{k}</dt>
      <dd className={tone ? `is-${tone}` : ""}>{children}</dd>
    </div>
  );
}

function Modal({ title, children, onClose, labelledBy }: { title: string; children: ReactNode; onClose: () => void; labelledBy: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("input, button")?.focus();
    return () => previous?.focus?.();
  }, []);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { event.stopPropagation(); onClose(); }
    if (event.key !== "Tab" || !ref.current) return;
    const items = [...ref.current.querySelectorAll<HTMLElement>("input, button:not([disabled])")];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  return (
    <div className="td-modal" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className="td-modal__box" role="dialog" aria-modal="true" aria-labelledby={labelledBy} onKeyDown={onKeyDown}>
        <h4 id={labelledBy}>{title}</h4>
        {children}
      </div>
    </div>
  );
}

function AddExcludedDialog({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useDemo();
  const [query, setQuery] = useState("");
  const [choice, setChoice] = useState<AppId | null>(null);
  const available = APP_IDS.filter((id) => !state.settings.excluded.includes(id));
  const matches = available.filter((id) => APPS[id].name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Modal title="Select an Application to Exclude" onClose={onClose} labelledBy="td-exclude-title">
      <p className="td-modal__sub">Select from applications previously detected by Trackora:</p>
      <input className="td-search" type="search" placeholder="Search applications..." value={query} aria-label="Search applications" onChange={(e) => { setQuery(e.target.value); setChoice(null); }} />
      <ul className="td-picklist" role="listbox" aria-label="Detected applications">
        {matches.map((id) => (
          <li key={id}>
            <button type="button" role="option" aria-selected={choice === id} className={choice === id ? "is-selected" : ""} onClick={() => setChoice(id)} onDoubleClick={() => { dispatch({ type: "exclude", app: id, excluded: true }); onClose(); }}>
              <AppIcon app={id} size={22} />{APPS[id].name}
            </button>
          </li>
        ))}
        {!matches.length ? <li className="td-picklist__none">No matching applications.</li> : null}
      </ul>
      <div className="td-modal__actions">
        <button type="button" className="td-btn" onClick={onClose}>Cancel</button>
        <button type="button" className="td-btn td-btn--primary" disabled={!choice} onClick={() => { if (choice) dispatch({ type: "exclude", app: choice, excluded: true }); onClose(); }}>Add Application</button>
      </div>
    </Modal>
  );
}

function usePauseRemaining(until: number | null | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [until]);
  return until ? Math.max(0, Math.round((until - now) / 1000)) : null;
}

const mmss = (s: number) => `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;

function TrackingTab() {
  const { state, dispatch } = useDemo();
  const { interval, pause, excluded } = state.settings;
  const remaining = usePauseRemaining(pause?.until);
  const [dialog, setDialog] = useState(false);
  const paused = pause !== null;

  return (
    <div className="td-settings__stack">
      <section className="td-card td-kvcard">
        <dl>
          <KV k="Tracking Status" tone={paused ? "warn" : "good"}>{paused ? "Paused" : "Active"}</KV>
          <KV k="Current Application">{paused ? "—" : "Trackora"}</KV>
          <KV k="Current Window">{paused ? "—" : "Trackora"}</KV>
          <KV k="Last Update">{paused ? "Tracking paused" : `${Math.min(interval, 2)} seconds ago`}</KV>
          <KV k="Tracking Interval">{interval} seconds</KV>
        </dl>
      </section>

      <section className="td-card">
        <ControlRow title="Polling Interval" text="Frequency at which the daemon fetches new window states.">
          <div className="td-segctl" role="group" aria-label="Polling interval">
            {[1, 3, 5, 10].map((value) => (
              <button key={value} type="button" className={interval === value ? "is-active" : ""} aria-pressed={interval === value} onClick={() => dispatch({ type: "settings", patch: { interval: value } })}>{value}s</button>
            ))}
          </div>
        </ControlRow>
      </section>

      <section className="td-card td-pause">
        <div className="td-pause__head">
          <div><strong>Pause Tracking</strong><span>Temporarily suspend session tracking across all applications.</span></div>
          <span className={`td-status ${paused ? "is-warn" : "is-good"}`} aria-live="polite">
            {paused ? (remaining !== null ? `⏸ Paused (${mmss(remaining)} remaining)` : "⏸ Paused until resumed") : "● Tracking Active"}
          </span>
        </div>
        <div className="td-pause__actions">
          {paused ? (
            <button type="button" className="td-btn td-btn--primary" onClick={() => dispatch({ type: "settings", patch: { pause: null } })}>▶ Resume Tracking</button>
          ) : (
            ([["15 min", 15], ["30 min", 30], ["1 hour", 60], ["Until resumed", null]] as const).map(([label, minutes]) => (
              <button key={label} type="button" className="td-btn" onClick={() => dispatch({ type: "settings", patch: { pause: { label, until: minutes ? Date.now() + minutes * 60_000 : null } } })}>
                {minutes ? "⏱" : "∞"} {label}
              </button>
            ))
          )}
        </div>
      </section>

      <section className="td-card td-excluded">
        <div className="td-pause__head">
          <div><strong>Excluded Applications</strong><span>Applications in this list will never be tracked.</span></div>
          <button type="button" className="td-btn td-btn--primary" onClick={() => setDialog(true)} disabled={excluded.length === APP_IDS.length}>+ Add Application</button>
        </div>
        {excluded.length ? (
          <ul>
            {excluded.map((id) => (
              <li key={id}>
                <AppIcon app={id} size={24} /><strong>{APPS[id].name}</strong>
                <button type="button" className="td-btn td-btn--small" onClick={() => dispatch({ type: "exclude", app: id, excluded: false })}>Remove</button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="td-excluded__none">No applications excluded.</p>
        )}
      </section>
      {dialog ? <AddExcludedDialog onClose={() => setDialog(false)} /> : null}
    </div>
  );
}

function DataTab() {
  const { view, toast } = useDemo();
  const sessions = view.totalSessions();
  const first = view.firstActiveDay();
  const size = 0.12 + (sessions * 260) / 1_048_576;
  const exportAll = () => {
    const rows = exportRows(view, 0, TODAY_INDEX);
    if (!rows.length) { toast({ title: "Nothing to export", message: "The sample database is empty." }); return; }
    const url = URL.createObjectURL(new Blob([JSON.stringify({ format: "trackora-sessions", version: 1, sample: true, sessions: rows }, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "trackora_sessions_sample.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ title: "Export Complete", message: `Exported ${rows.length.toLocaleString("en-US")} sample sessions.` });
  };
  return (
    <div className="td-settings__stack">
      <section className="td-card td-kvcard">
        <dl>
          <KV k="Database Size">{size.toFixed(2)} MB</KV>
          <KV k="Total Sessions">{sessions.toLocaleString("en-US")}</KV>
          <KV k="Database Path" tone="mono">C:\Users\you\AppData\Local\trackora\trackora.db</KV>
          <KV k="Tracking Range">{first >= 0 ? `${fmtLongDate(first).replace(/^(\w{3})\w*/, "$1")} — ${fmtLongDate(TODAY_INDEX).replace(/^(\w{3})\w*/, "$1")}` : "No data available"}</KV>
        </dl>
      </section>
      <div className="td-actions">
        <button type="button" className="td-card td-action" disabled><span aria-hidden="true">📥</span>Backup Database<small>Desktop app</small></button>
        <button type="button" className="td-card td-action" onClick={exportAll}><span aria-hidden="true">📤</span>Export JSON<small>Sample data</small></button>
        <button type="button" className="td-card td-action" disabled><span aria-hidden="true">🔄</span>Import JSON<small>Desktop app</small></button>
        <button type="button" className="td-card td-action" disabled><span aria-hidden="true">📂</span>Open Data Folder<small>Desktop app</small></button>
      </div>
    </div>
  );
}

function AdvancedTab() {
  const { state, dispatch, toast } = useDemo();
  const [confirm, setConfirm] = useState<null | "today" | "all">(null);
  const apply = () => {
    if (confirm === "today") {
      dispatch({ type: "dataMode", mode: state.dataMode === "wiped" ? "wiped" : "today-cleared" });
      toast({ title: "Data Reset", message: "Today's tracking data has been cleared." });
    } else {
      dispatch({ type: "dataMode", mode: "wiped" });
      toast({ title: "Database Wiped", message: "All tracking data has been permanently wiped." });
    }
    setConfirm(null);
  };
  return (
    <div className="td-settings__stack">
      <section className="td-card">
        <ControlRow title="Auto Backup" text="Automatically backup DB every 24 hours.">
          <Toggle label="Auto Backup" checked={state.settings.autoBackup} onChange={(value) => dispatch({ type: "settings", patch: { autoBackup: value } })} />
        </ControlRow>
      </section>
      <p className="td-danger">Danger zone</p>
      <div className="td-actions td-actions--2">
        <button type="button" className="td-card td-action td-action--danger" onClick={() => setConfirm("today")}><span aria-hidden="true">🗑️</span>Reset Today&apos;s Data</button>
        <button type="button" className="td-card td-action td-action--danger" onClick={() => setConfirm("all")}><span aria-hidden="true">⚠️</span>Wipe Database Completely</button>
      </div>
      <p className="td-note">In this preview, these actions only clear the sample data. Use Reset demo to restore it.</p>
      {confirm ? (
        <Modal title={confirm === "today" ? "Reset Today's Data" : "Wipe Database"} onClose={() => setConfirm(null)} labelledBy="td-confirm-title">
          <p className="td-modal__sub">{confirm === "today" ? "Delete all tracking data recorded for today? This cannot be undone." : "Permanently delete all tracking data? This cannot be undone."}</p>
          <div className="td-modal__actions">
            <button type="button" className="td-btn" onClick={() => setConfirm(null)}>Cancel</button>
            <button type="button" className="td-btn td-btn--danger-solid" onClick={apply}>{confirm === "today" ? "Reset" : "Wipe"}</button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function GeneralTab() {
  const { state, dispatch } = useDemo();
  const g = state.settings.general;
  const rows: [keyof typeof g, string, string][] = [
    ["autoTrack", "Auto-Track on Startup", "Automatically start tracking in the background when logging into Windows."],
    ["startMinimized", "Start Minimized", "Open the application in the background."],
    ["notifications", "Notifications", "Show alerts for focus goals and system events."],
    ["tray", "Minimize to Tray", "Keep Trackora running when closing the window."],
  ];
  return (
    <section className="td-card td-controls">
      {rows.map(([key, title, text]) => (
        <ControlRow key={key} title={title} text={text}>
          <Toggle label={title} checked={g[key]} onChange={(value) => dispatch({ type: "general", key, value })} />
        </ControlRow>
      ))}
    </section>
  );
}

function AboutTab() {
  return (
    <div className="td-settings__stack">
      <div className="td-about"><AppIcon app="trackora" size={44} /><strong>Trackora</strong></div>
      <section className="td-card td-kvcard">
        <dl>
          <KV k="Trackora Version">v2.4.0</KV>
          <KV k="Tracking Engine">Win32 Native</KV>
          <KV k="Database Version">v1</KV>
          <KV k="Operating System">Windows 11</KV>
        </dl>
      </section>
      <div className="td-actions td-actions--2">
        <a className="td-card td-action" href="https://github.com/SamXop123/Trackora" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">🌐</span>GitHub Repository</a>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { state, dispatch } = useDemo();
  const tab = state.settings.tab;
  const content = useMemo(() => ({ General: <GeneralTab />, Tracking: <TrackingTab />, Data: <DataTab />, Advanced: <AdvancedTab />, About: <AboutTab /> }), []);
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = TABS[(index + delta + TABS.length) % TABS.length];
    dispatch({ type: "settings", patch: { tab: next } });
    requestAnimationFrame(() => document.getElementById(`td-tab-${next}`)?.focus());
  };
  return (
    <div className="td-settings">
      <PageHeader title="Settings" subtitle="Configure your tracking preferences and database options" />
      <div className="td-tabs" role="tablist" aria-label="Settings sections">
        {TABS.map((name, index) => (
          <button
            key={name}
            id={`td-tab-${name}`}
            type="button"
            role="tab"
            aria-selected={tab === name}
            aria-controls="td-tabpanel"
            tabIndex={tab === name ? 0 : -1}
            className={`td-pill ${tab === name ? "is-active" : ""}`}
            onClick={() => dispatch({ type: "settings", patch: { tab: name } })}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {name}
          </button>
        ))}
      </div>
      <div id="td-tabpanel" role="tabpanel" aria-labelledby={`td-tab-${tab}`}>{content[tab]}</div>
    </div>
  );
}
