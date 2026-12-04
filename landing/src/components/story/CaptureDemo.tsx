"use client";
import { CSSProperties, useEffect, useState } from "react";

type App = { name: string; color: string; glyph: string };

const APPS: Record<string, App> = {
  code: { name: "VS Code", color: "#3b7bff", glyph: "</>" },
  brave: { name: "Brave", color: "#fb6a3c", glyph: "B" },
  chrome: { name: "Chrome", color: "#3fb27f", glyph: "C" },
  terminal: { name: "Terminal", color: "#9aa5b4", glyph: ">_" },
};

/* Sequence taken from the real Trackora timeline screenshot. */
const STEPS = [
  { app: "brave", title: "GNOME Shell Extension Developer Documentation - Brave", start: "3:05", end: "3:19", duration: "13m" },
  { app: "code", title: "dashboard_window.py - Trackora - Visual Studio Code", start: "3:19", end: "3:31", duration: "11m" },
  { app: "terminal", title: "sam@fedora: ~ (htop)", start: "3:31", end: "3:33", duration: "2m" },
  { app: "chrome", title: "Google Chrome", start: "3:34", end: "3:52", duration: "17m" },
] as const;

const WINDOWS = ["code", "brave", "terminal", "chrome"] as const;

function AppTile({ app, size = "md" }: { app: App; size?: "sm" | "md" }) {
  return (
    <span className={`cap-tile cap-tile--${size}`} style={{ "--app": app.color } as CSSProperties} aria-hidden="true">
      {app.glyph}
    </span>
  );
}

export default function CaptureDemo() {
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setStep((current) => (current + 1) % STEPS.length), 2600);
    return () => window.clearInterval(timer);
  }, []);

  const current = STEPS[step];
  const visible = [0, 1, 2, 3].map((offset) => STEPS[(step - offset + STEPS.length) % STEPS.length]);

  return (
    <div className="cap-demo">
      <div className="cap-demo__grid">
        {/* 1. Desktop with the focused window */}
        <div className="cap-panel cap-panel--desktop">
          <div className="cap-panel__head">
            <span>Your desktop</span>
            <span className="cap-live"><i />Observing</span>
          </div>
          <div className="cap-desktop" aria-hidden="true">
            {WINDOWS.map((key, index) => {
              const app = APPS[key];
              const focused = current.app === key;
              return (
                <div
                  key={key}
                  className={`cap-window ${focused ? "is-focused" : ""}`}
                  style={{ "--i": index, "--app": app.color } as CSSProperties}
                >
                  <div className="cap-window__bar"><AppTile app={app} size="sm" />{app.name}</div>
                  <div className="cap-window__body"><i /><i /><i /></div>
                </div>
              );
            })}
          </div>
          <div className="cap-focus">
            <span>Focused window</span>
            <strong key={current.title}>{current.title}</strong>
          </div>
        </div>

        {/* 2. Event detection */}
        <div className="cap-connector" aria-hidden="true">
          <span className="cap-connector__line"><i key={step} /></span>
          <span className="cap-connector__label">focus change</span>
        </div>

        {/* 3. Session stream */}
        <div className="cap-panel cap-panel--stream">
          <div className="cap-panel__head">
            <span>Session stream</span>
            <span>Today</span>
          </div>
          <ol className="cap-stream" aria-label="Sessions recorded automatically">
            {visible.map((session, index) => {
              const app = APPS[session.app];
              return (
                <li key={`${session.start}-${step}-${index}`} className={`cap-row ${index === 0 ? "is-recording" : ""}`}>
                  <AppTile app={app} />
                  <div className="cap-row__text">
                    <strong>{app.name}</strong>
                    <span>{session.title}</span>
                  </div>
                  <div className="cap-row__time">
                    <b>{index === 0 ? "Recording" : session.duration}</b>
                    <span>{session.start} → {index === 0 ? "now" : session.end}</span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <ol className="cap-steps">
        <li><span>01</span><div><strong>Focus changes are captured</strong><p>Every switch between applications becomes a time boundary.</p></div></li>
        <li><span>02</span><div><strong>Idle time is left out</strong><p>Sleep, screen lock and inactivity are not counted as work.</p></div></li>
        <li><span>03</span><div><strong>Sessions are formed</strong><p>The raw stream becomes a history you can read and search.</p></div></li>
      </ol>
    </div>
  );
}
