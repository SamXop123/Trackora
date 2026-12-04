"use client";

import { CSSProperties, useState } from "react";

type Mode = "simple" | "technical";

const LAYERS = [
  {
    id: "observe",
    index: "01",
    name: "Active window",
    simple: "Trackora notices which application has your attention.",
    technical: "Windows uses native Win32 foreground-window APIs. GNOME Wayland uses a GNOME Shell observer over DBus.",
    tag: "OBSERVE",
    color: "#4f91ff",
  },
  {
    id: "session",
    index: "02",
    name: "Session engine",
    simple: "Focus changes become clean sessions while idle time is left out.",
    technical: "The background tracker groups contiguous focus events, applies idle thresholds and safely closes stale sessions.",
    tag: "PROCESS",
    color: "#28d9ff",
  },
  {
    id: "database",
    index: "03",
    name: "Local database",
    simple: "Your history is written to a SQLite file on your computer.",
    technical: "Indexed timestamp ranges support fast aggregation, backup, export and restore without a remote database.",
    tag: "STORE",
    color: "#31d6a4",
  },
  {
    id: "analytics",
    index: "04",
    name: "Analytics",
    simple: "Sessions become daily, weekly and application-level patterns.",
    technical: "Single-pass aggregation and cached range queries calculate durations, categories, peak hours and focus metrics.",
    tag: "UNDERSTAND",
    color: "#8c7cff",
  },
  {
    id: "interface",
    index: "05",
    name: "Desktop interface",
    simple: "Open Trackora when you want to understand the day.",
    technical: "The native PySide6 interface renders dashboard, timeline, calendar, insights, application and report views.",
    tag: "REVEAL",
    color: "#d6edff",
  },
];

export default function ArchitectureExplorer() {
  const [mode, setMode] = useState<Mode>("simple");
  const [activeId, setActiveId] = useState(LAYERS[2].id);
  const active = LAYERS.find((layer) => layer.id === activeId) ?? LAYERS[0];

  return (
    <div className="architecture-explorer">
      <div className="architecture-controls" aria-label="Architecture detail level">
        {(["simple", "technical"] as Mode[]).map((value) => (
          <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}>
            {value === "simple" ? "Simple" : "Technical"}
          </button>
        ))}
      </div>

      <div className="architecture-visual" aria-label="Five layers of Trackora architecture">
        <div className="architecture-stack" aria-hidden="true">
          {LAYERS.map((layer, index) => (
            <span
              key={layer.id}
              className={activeId === layer.id ? "is-active" : ""}
              style={{ "--layer-index": index, "--layer-color": layer.color } as CSSProperties}
            />
          ))}
        </div>
        <div className="architecture-layer-list">
          {LAYERS.map((layer) => (
            <button
              key={layer.id}
              type="button"
              className={activeId === layer.id ? "is-active" : ""}
              onMouseEnter={() => setActiveId(layer.id)}
              onFocus={() => setActiveId(layer.id)}
              onClick={() => setActiveId(layer.id)}
            >
              <span>{layer.index}</span>
              <strong>{layer.name}</strong>
              <i style={{ background: layer.color }} />
            </button>
          ))}
        </div>
      </div>

      <div className="architecture-detail" aria-live="polite">
        <div>
          <span style={{ color: active.color }}>{active.index} / {active.tag}</span>
          <h3>{active.name}</h3>
        </div>
        <p>{mode === "simple" ? active.simple : active.technical}</p>
      </div>
    </div>
  );
}
