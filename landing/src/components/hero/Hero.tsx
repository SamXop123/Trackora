"use client";
import Image from "next/image";
import { PointerEvent, useEffect, useRef } from "react";
import { LATEST_WINDOWS_SETUP_URL } from "@/lib/trackora-data";

function WindowsIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path fill="currentColor" d="M1.5 2.9 6.9 2.2v5.2H1.5V2.9Zm6.2-.8L14.5 1v6.4H7.7V2.1ZM1.5 8.2h5.4v5.2l-5.4-.7V8.2Zm6.2 0h6.8V15l-6.8-.9V8.2Z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path fill="currentColor" d="M8 .2a8 8 0 0 0-2.5 15.6c.4.1.5-.2.5-.4v-1.5c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.3 1.9.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.5 7.5 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3.1-1.9 3.8-3.6 4 .3.3.6.8.6 1.5v2.2c0 .2.1.5.6.4A8 8 0 0 0 8 .2Z" />
    </svg>
  );
}

function ArrowDown() {
  return (
    <svg className="btn__trail" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 3v9M4.5 8.5 8 12l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WindowFrame({ src, alt, title, width = 1918, height = 1043, priority = false }: { src: string; alt: string; title: string; width?: number; height?: number; priority?: boolean }) {
  return (
    <div className="app-window__frame">
      <div className="app-window__bar" aria-hidden="true">
        <span className="app-window__title">
          <Image src="/trackora_logo.png" alt="" width={14} height={14} />
          {title}
        </span>
        <span className="app-window__controls"><i /><i /><i /></span>
      </div>
      <Image
        className="app-window__shot"
        src={src}
        alt={alt}
        width={width}
        height={height}
        quality={95}
        priority={priority}
        sizes="(max-width: 720px) calc(100vw - 40px), (max-width: 1100px) calc(100vw - 48px), 805px"
      />
    </div>
  );
}

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const progress = Math.min(Math.max(window.scrollY / Math.max(section.offsetHeight, 1), 0), 1);
        section.style.setProperty("--settle", progress.toFixed(3));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || !sectionRef.current) return;
    const bounds = sectionRef.current.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    sectionRef.current.style.setProperty("--px", x.toFixed(3));
    sectionRef.current.style.setProperty("--py", y.toFixed(3));
  };

  const onPointerLeave = () => {
    sectionRef.current?.style.setProperty("--px", "0");
    sectionRef.current?.style.setProperty("--py", "0");
  };

  return (
    <section
      ref={sectionRef}
      id="observatory-hero"
      className="hero"
      aria-labelledby="hero-title"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <div id="main-content" className="hero__inner">
        <div className="hero__copy">
          <p className="hero__label">
            <span className="hero__label-mark" aria-hidden="true" />
            Desktop time tracking for Windows and Linux
          </p>
          <h1 id="hero-title" className="hero__title">
            See where your day&nbsp;went.
          </h1>
          <p className="hero__lede">
            Trackora records which applications you use and for how long, then turns it into a
            timeline you can read at a glance. No timers, no account. Everything stays on your computer.
          </p>
          <div className="hero__actions">
            <a className="btn btn--primary" href={LATEST_WINDOWS_SETUP_URL} rel="noopener">
              <WindowsIcon />
              <span>Download for Windows</span>
              <ArrowDown />
            </a>
            <a className="btn btn--secondary" href="https://github.com/SamXop123/Trackora" rel="noopener">
              <GitHubIcon />
              <span>View source</span>
            </a>
          </div>
          <p className="hero__meta">
            <span>Windows 10 &amp; 11</span>
            <span>Fedora GNOME</span>
            <a href="#download">All downloads</a>
          </p>
        </div>

        <figure className="showcase">
          <div className="showcase__stage">
            <div className="app-window app-window--back" aria-hidden="true">
              <WindowFrame src="/product/timeline.png" alt="" title="Trackora — Timeline" />
            </div>
            <div className="app-window app-window--front">
              <WindowFrame
                src="/product/dashboard-day.png"
                alt="Trackora dashboard showing 2 hours 47 minutes of screen time, an hourly activity chart and top applications"
                title="Trackora — Dashboard"
                width={1919}
                height={996}
                priority
              />
            </div>
          </div>
        </figure>
      </div>

    </section>
  );
}
