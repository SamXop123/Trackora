/* eslint-disable react-hooks/immutability -- Shared animation refs are intentionally mutated without React renders. */
"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dynamic from "next/dynamic";
import { PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import type { Activity, ObservatoryMotion } from "./ObservatoryCanvas";

const DynamicObservatoryCanvas = dynamic(() => import("./ObservatoryCanvas"), { ssr: false });

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

type RenderMode = "checking" | "webgl" | "static";
type RenderQuality = "full" | "compact";

const CHAPTERS = [
  "#observatory-hero",
  "#capture",
  "#replay",
  "#patterns",
  "#privacy",
  "#inside-trackora",
  "#download",
];

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(window.WebGL2RenderingContext && canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true }));
  } catch {
    return false;
  }
}

export default function ObservatoryClient() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<RenderMode>("checking");
  const [quality, setQuality] = useState<RenderQuality>("full");
  const [ready, setReady] = useState(false);
  const [activity, setActivity] = useState<Activity | null>(null);
  const pointerFrame = useRef(0);
  const pendingPointer = useRef({ x: 0, y: 0 });

  const motion = useMemo<ObservatoryMotion>(() => ({
    scroll: { current: 0 },
    chapter: { current: 0 },
    pointer: { current: { x: 0, y: 0 } },
    invalidate: { current: null },
    activeUntil: { current: 0 },
  }), []);

  useEffect(() => () => cancelAnimationFrame(pointerFrame.current), []);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const chooseMode = () => {
      const lowPower = (device.deviceMemory !== undefined && device.deviceMemory <= 2) || device.connection?.saveData === true;
      const narrowFallback = window.innerWidth <= 340;
      const nextQuality: RenderQuality = window.innerWidth <= 1024 || coarsePointer.matches ? "compact" : "full";
      setQuality(nextQuality);
      setMode(reducedMotion.matches || lowPower || narrowFallback || !supportsWebGL() ? "static" : "webgl");
    };
    let resizeFrame = 0;
    const scheduleMode = () => {
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        chooseMode();
      });
    };
    chooseMode();
    reducedMotion.addEventListener("change", chooseMode);
    coarsePointer.addEventListener("change", chooseMode);
    window.addEventListener("resize", scheduleMode, { passive: true });

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        motion.activeUntil.current = performance.now() + 500;
        motion.invalidate.current?.();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelAnimationFrame(resizeFrame);
      reducedMotion.removeEventListener("change", chooseMode);
      coarsePointer.removeEventListener("change", chooseMode);
      window.removeEventListener("resize", scheduleMode);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [motion]);

  useEffect(() => {
    const shell = hostRef.current?.parentElement;
    if (ready) shell?.classList.add("has-webgl");
    return () => shell?.classList.remove("has-webgl");
  }, [ready]);

  useGSAP(() => {
    if (mode !== "webgl") return;
    const hero = document.querySelector<HTMLElement>(CHAPTERS[0]);
    const copy = document.querySelector<HTMLElement>(".hero-copy");
    const readout = document.querySelector<HTMLElement>(".hero-decode");
    const index = document.querySelector<HTMLElement>(".hero-index");
    if (!hero) return;

    const triggers: ScrollTrigger[] = [];
    const activateFrame = () => {
      motion.activeUntil.current = performance.now() + 240;
      motion.invalidate.current?.();
    };

    triggers.push(ScrollTrigger.create({
      trigger: hero,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.65,
      onUpdate: (self) => {
        motion.scroll.current = self.progress;
        motion.chapter.current = self.progress;
        hostRef.current?.classList.toggle("is-beyond-hero", self.progress > 0.92);
        activateFrame();
      },
    }));

    CHAPTERS.slice(1).forEach((selector, offset) => {
      const section = document.querySelector<HTMLElement>(selector);
      if (!section) return;
      const chapterIndex = offset + 1;
      triggers.push(ScrollTrigger.create({
        trigger: section,
        start: "top 72%",
        end: "bottom 28%",
        onEnter: () => {
          motion.chapter.current = chapterIndex;
          hostRef.current?.classList.add("is-beyond-hero");
          activateFrame();
        },
        onEnterBack: () => {
          motion.chapter.current = chapterIndex + 0.98;
          activateFrame();
        },
        onUpdate: (self) => {
          if (!self.isActive) return;
          motion.chapter.current = chapterIndex + self.progress;
          activateFrame();
        },
      }));
    });

    const heroTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: hero,
        start: "12% top",
        end: "82% bottom",
        scrub: 0.8,
      },
    });
    if (copy) heroTimeline.to(copy, { yPercent: -10, opacity: 0.16, ease: "none" }, 0);
    if (readout) heroTimeline.fromTo(readout, { opacity: 0, y: 34 }, { opacity: 1, y: 0, ease: "none" }, 0.22);
    if (index) heroTimeline.to(index, { opacity: 0.25, ease: "none" }, 0);

    const revealTargets = gsap.utils.toArray<HTMLElement>("[data-reveal]");
    revealTargets.forEach((element) => {
      gsap.fromTo(element, { autoAlpha: 0, y: 24 }, {
        autoAlpha: 1,
        y: 0,
        duration: 0.72,
        ease: "power2.out",
        scrollTrigger: { trigger: element, start: "top 88%", once: true },
      });
    });

    return () => {
      triggers.forEach((trigger) => trigger.kill());
      heroTimeline.kill();
    };
  }, { dependencies: [mode], revertOnUpdate: true });

  const updatePointer = (event: PointerEvent<HTMLDivElement>) => {
    if (mode !== "webgl" || quality !== "full" || !hostRef.current) return;
    const bounds = hostRef.current.getBoundingClientRect();
    pendingPointer.current = {
      x: (((event.clientX - bounds.left) / bounds.width - 0.5) * 2) * 0.78,
      y: (((event.clientY - bounds.top) / bounds.height - 0.5) * 2) * 0.78,
    };
    if (pointerFrame.current) return;
    pointerFrame.current = requestAnimationFrame(() => {
      pointerFrame.current = 0;
      motion.pointer.current = pendingPointer.current;
      motion.activeUntil.current = performance.now() + 360;
      motion.invalidate.current?.();
    });
  };

  const resetPointer = () => {
    cancelAnimationFrame(pointerFrame.current);
    pointerFrame.current = 0;
    pendingPointer.current = { x: 0, y: 0 };
    motion.pointer.current = pendingPointer.current;
    motion.activeUntil.current = performance.now() + 360;
    motion.invalidate.current?.();
  };

  return (
    <div
      ref={hostRef}
      className={`observatory-client ${ready ? "is-ready" : ""} ${mode === "static" ? "is-static" : ""} is-${quality}`}
      onPointerMove={updatePointer}
      onPointerLeave={resetPointer}
      aria-hidden="true"
    >
      {mode === "webgl" ? (
        <DynamicObservatoryCanvas
          motion={motion}
          quality={quality}
          onHover={setActivity}
          onReady={() => setReady(true)}
          onContextLost={() => {
            setReady(false);
            setMode("static");
          }}
        />
      ) : null}

      <div className={`activity-tooltip ${activity ? "is-visible" : ""}`}>
        <div className="activity-tooltip__topline">
          <span className="activity-tooltip__signal" style={{ background: activity?.color }} />
          <span>{activity?.time ?? "09:02"}</span>
          <span className="activity-tooltip__duration">{activity?.duration ?? "1h 46m"}</span>
        </div>
        <strong>{activity?.app ?? "VS Code"}</strong>
        <p>{activity?.detail ?? "Focused development session"}</p>
      </div>

      <div className="observatory-axis">
        <span>00</span><span>06</span><span>12</span><span>18</span><span>24</span>
      </div>
    </div>
  );
}
