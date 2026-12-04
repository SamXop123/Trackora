"use client";
import Image from "next/image";
import { KeyboardEvent, memo, ReactNode, useState } from "react";
import { APPS, AppId, Category, CATEGORY_COLORS } from "./data";

export function AppIcon({ app, size = 28 }: { app: AppId; size?: number }) {
  return (
    <span className="td-appicon" style={{ width: size, height: size }} aria-hidden="true">
      <Image src={APPS[app].icon} alt="" width={size} height={size} unoptimized />
    </span>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`td-switch ${checked ? "is-on" : ""}`} onClick={() => onChange(!checked)}>
      <span />
    </button>
  );
}

export function Pills<T extends string>({ options, value, onChange, label }: { options: [T, string][]; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div className="td-pills" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" className={`td-pill ${value === key ? "is-active" : ""}`} aria-pressed={value === key} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  return (
    <header className="td-head">
      <div>
        <h3>{title}</h3>
        <p>{subtitle}</p>
      </div>
      {children ? <div className="td-head__side">{children}</div> : null}
    </header>
  );
}

export function Empty({ glyph, title, text }: { glyph: ReactNode; title: string; text: string }) {
  return (
    <div className="td-empty">
      <span aria-hidden="true">{glyph}</span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

/* Category icons copied from _CATEGORY_SVGS in trackora/gui/pages/insights.py. */
const CATEGORY_PATHS: Record<Category, ReactNode> = {
  Browsers: <><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></>,
  Development: <><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></>,
  Music: <><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></>,
  Communication: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  Utilities: <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />,
  System: <><circle cx="12" cy="12" r="3" /><path d="M12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></>,
  Other: <><polygon points="12 2 21 6.92 12 12 3 6.92 12 2" /><polygon points="12 22.08 12 12 3 6.92 3 17.08 12 22.08" /><polygon points="12 12 21 6.92 21 17.08 12 22.08" /></>,
};

export function CategoryIcon({ category, size = 16 }: { category: Category; size?: number }) {
  return (
    <svg className="td-caticon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={CATEGORY_COLORS[category]} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {CATEGORY_PATHS[category]}
    </svg>
  );
}

const BADGE_PREFIX: Partial<Record<Category, string>> = { Development: "</> ", Browsers: "◍ ", Communication: "✉ ", Utilities: "▭ ", Music: "♪ " };
export function CategoryBadge({ category }: { category: Category }) {
  const color = CATEGORY_COLORS[category];
  return (
    <span className="td-badge" style={{ color, background: `color-mix(in srgb, ${color} 10%, transparent)`, borderColor: `color-mix(in srgb, ${color} 22%, transparent)` }}>
      {BADGE_PREFIX[category] ?? ""}{category.toUpperCase()}
    </span>
  );
}

/* Sidebar icons, drawn to match the desktop app's outline glyphs. */
const NAV_PATHS: Record<string, ReactNode> = {
  dashboard: <path d="M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4z" />,
  timeline: <><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5V12h8.5" fill="currentColor" fillOpacity="0.35" /></>,
  calendar: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 9.5h16M8.5 3v4M15.5 3v4M8 13h2M14 13h2M8 16.5h2M14 16.5h2" /></>,
  applications: <><rect x="4" y="4" width="16" height="16" rx="1.5" /><path d="M12 4v16M4 12h16" /></>,
  insights: <><path d="m12 3 9 9-9 9-9-9z" /><path d="m12 8 4 4-4 4-4-4z" fill="currentColor" fillOpacity="0.4" /></>,
  reports: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
};

export function NavIcon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {NAV_PATHS[name]}
    </svg>
  );
}

export const Chevron = ({ dir = "right" }: { dir?: "left" | "right" }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="td-chev">
    <path d={dir === "right" ? "M6 3.5 10.5 8 6 12.5" : "M10 3.5 5.5 8l4.5 4.5"} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ------------------------------------------------------------------ chart */

type ChartProps = {
  values: number[];
  label: string;
  xLabels?: (string | null)[];
  valueLabels?: (string | null)[];
  yTicks?: string[];
  max?: number;
  highlight?: number | null;
  tooltip: (index: number) => { title: string; value: string };
  onSelect?: (index: number) => void;
  height?: number;
  variant?: "rounded" | "pill";
};

/** Lightweight DOM bar chart. Hover or arrow keys inspect a bar; Enter selects it when onSelect is given. */
export const BarChart = memo(function BarChart({ values, label, xLabels, valueLabels, yTicks, max, highlight = null, tooltip, onSelect, height = 220, variant = "rounded" }: ChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const top = Math.max(max ?? 0, ...values, 1);
  const n = values.length;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const start = hover ?? highlight ?? (event.key === "ArrowRight" ? -1 : n);
      setHover(Math.min(n - 1, Math.max(0, start + (event.key === "ArrowRight" ? 1 : -1))));
    } else if ((event.key === "Enter" || event.key === " ") && hover !== null && onSelect) {
      event.preventDefault();
      onSelect(hover);
    } else if (event.key === "Escape") {
      setHover(null);
    }
  };

  const tip = hover !== null ? tooltip(hover) : null;

  return (
    <div className={`td-chart td-chart--${variant} ${yTicks ? "has-y" : ""}`} style={{ height }}>
      {yTicks ? (
        <div className="td-chart__y" aria-hidden="true">
          {yTicks.map((tick) => <span key={tick}>{tick}</span>)}
        </div>
      ) : null}
      <div
        className="td-chart__plot"
        tabIndex={0}
        role="group"
        aria-label={`${label}. Use the left and right arrow keys to inspect values.`}
        onKeyDown={onKeyDown}
        onMouseLeave={() => setHover(null)}
        onBlur={() => setHover(null)}
      >
        {yTicks ? (
          <div className="td-chart__grid" aria-hidden="true">
            {yTicks.map((tick) => <i key={tick} />)}
          </div>
        ) : null}
        <div className="td-chart__bars">
          {values.map((value, i) => {
            const h = value > 0 ? Math.max((value / top) * 100, 2.5) : 0;
            return (
              <div
                key={i}
                className={`td-chart__slot ${hover === i ? "is-hover" : ""} ${highlight === i ? "is-highlight" : ""} ${onSelect ? "is-selectable" : ""}`}
                onMouseEnter={() => setHover(i)}
                onClick={onSelect ? () => onSelect(i) : undefined}
              >
                {valueLabels?.[i] ? <span className="td-chart__value" style={{ bottom: `calc(${h}% + 6px)` }}>{valueLabels[i]}</span> : null}
                {value > 0 ? <span className="td-chart__bar" style={{ height: `${h}%` }} /> : <span className="td-chart__stub" />}
              </div>
            );
          })}
        </div>
        {tip && hover !== null ? (
          <div
            className="td-tip"
            role="status"
            style={{
              left: `${((hover + 0.5) / n) * 100}%`,
              transform: `translateX(-${(hover + 0.5) / n < 0.18 ? 18 : (hover + 0.5) / n > 0.82 ? 82 : 50}%)`,
            }}
          >
            <span>{tip.title}</span>
            <strong>{tip.value}</strong>
          </div>
        ) : null}
      </div>
      {xLabels ? (
        <div className="td-chart__x" aria-hidden="true">
          {xLabels.map((text, i) => <span key={i} className={highlight === i ? "is-highlight" : ""}>{text ?? ""}</span>)}
        </div>
      ) : null}
    </div>
  );
});
