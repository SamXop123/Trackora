"use client";

import Image from "next/image";
import { KeyboardEvent, useState } from "react";

const VIEWS = [
  {
    id: "week",
    label: "Weekly rhythm",
    image: "/product/dashboard-week.png",
    width: 1919,
    height: 1003,
    alt: "Trackora weekly dashboard showing screen time, weekly activity and top applications",
    index: "01",
    metric: "42h 24m",
    metricLabel: "weekly activity",
    description: "Pull back from one day and compare the shape of your week.",
  },
  {
    id: "apps",
    label: "Applications",
    image: "/product/applications.png",
    width: 1918,
    height: 1043,
    alt: "Trackora applications view showing ranked application usage",
    index: "02",
    metric: "5 apps",
    metricLabel: "ranked by time",
    description: "See which applications occupied your attention and for how long.",
  },
  {
    id: "insights",
    label: "Focus patterns",
    image: "/product/insights.png",
    width: 1918,
    height: 1043,
    alt: "Trackora insights view showing focus and activity patterns",
    index: "03",
    metric: "29h 40m",
    metricLabel: "focused time",
    description: "Reveal focus periods, peak hours and the categories behind your day.",
  },
  {
    id: "reports",
    label: "Long-range reports",
    image: "/product/reports-monthly.png",
    width: 1918,
    height: 1043,
    alt: "Trackora monthly reports view showing historical usage analysis",
    index: "04",
    metric: "30 days",
    metricLabel: "in context",
    description: "Zoom out to understand longer-term changes without losing the detail.",
  },
];

export default function PatternGallery() {
  const [activeId, setActiveId] = useState(VIEWS[0].id);
  const active = VIEWS.find((view) => view.id === activeId) ?? VIEWS[0];

  const moveTab = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    let nextIndex = index;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + VIEWS.length) % VIEWS.length;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % VIEWS.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = VIEWS.length - 1;
    setActiveId(VIEWS[nextIndex].id);
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role='tab']")[nextIndex]?.focus();
  };

  return (
    <div className="pattern-gallery">
      <div className="pattern-gallery__nav" role="tablist" aria-label="Trackora product views">
        {VIEWS.map((view, index) => (
          <button
            key={view.id}
            type="button"
            role="tab"
            id={`pattern-tab-${view.id}`}
            aria-selected={activeId === view.id}
            aria-controls="pattern-gallery-panel"
            className={activeId === view.id ? "is-active" : ""}
            tabIndex={activeId === view.id ? 0 : -1}
            onClick={() => setActiveId(view.id)}
            onKeyDown={(event) => moveTab(event, index)}
          >
            <span>{view.index}</span>
            <strong>{view.label}</strong>
          </button>
        ))}
      </div>

      <div id="pattern-gallery-panel" className="pattern-gallery__stage" role="tabpanel" aria-labelledby={`pattern-tab-${active.id}`}>
        <div className="pattern-gallery__image">
          <Image
            key={active.id}
            src={active.image}
            alt={active.alt}
            width={active.width}
            height={active.height}
            quality={95}
            sizes="(max-width: 800px) calc(100vw - 40px), (max-width: 1200px) 72vw, 980px"
            className="is-active"
          />
          <div className="pattern-gallery__scan" aria-hidden="true" />
        </div>
        <div className="pattern-gallery__caption" aria-live="polite">
          <div>
            <strong>{active.metric}</strong>
            <span>{active.metricLabel}</span>
          </div>
          <p>{active.description}</p>
          <span>REAL TRACKORA INTERFACE</span>
        </div>
      </div>
    </div>
  );
}
