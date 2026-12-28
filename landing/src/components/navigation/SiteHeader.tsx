"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MouseEvent, useEffect, useRef, useState } from "react";

const LINKS = [
  { href: "/windows", label: "Windows" },
  { href: "/linux", label: "Linux" },
  { href: "/privacy", label: "Privacy" },
  { href: "/compare", label: "Compare" },
  { href: "/faq", label: "FAQ" },
];

function Mark() {
  return <Image className="topbar__logo" src="/trackora_logo_sm.png" alt="Trackora Desktop logo" width={24} height={24} priority />;
}

function DownloadGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 3v8M4.8 7.8 8 11l3.2-3.2M3.5 13h9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GitHubGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path fill="currentColor" d="M8 .2a8 8 0 0 0-2.5 15.6c.4.1.5-.2.5-.4v-1.5c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.3 1.9.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.5 7.5 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3.1-1.9 3.8-3.6 4 .3.3.6.8.6 1.5v2.2c0 .2.1.5.6.4A8 8 0 0 0 8 .2Z" />
    </svg>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let frame = 0;
    const updateHeader = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const nextScrolled = window.scrollY > 28;
        setScrolled((current) => (current === nextScrolled ? current : nextScrolled));
      });
    };

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateHeader);
    };
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !open) return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const closeOnDesktop = () => {
      if (window.innerWidth > 720) setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnDesktop);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnDesktop);
    };
  }, [open]);

  const scrollOnHome = (event: MouseEvent<HTMLAnchorElement>, selector: string) => {
    if (!isHome) return;
    const target = document.querySelector<HTMLElement>(selector);
    if (!target) return;
    event.preventDefault();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const headerOffset = document.querySelector<HTMLElement>(".site-header")?.offsetHeight ?? 0;
    window.scrollTo({ top: target.offsetTop - headerOffset, behavior: reducedMotion ? "auto" : "smooth" });
    setOpen(false);
  };

  return (
    <>
      <header className={`site-header topbar ${scrolled ? "is-scrolled" : ""} ${open ? "is-open" : ""}`}>
        <Link
          className="topbar__brand"
          href={isHome ? "#observatory-hero" : "/"}
          aria-label="Trackora Desktop home"
          onClick={(event) => {
            if (isHome) scrollOnHome(event, "#observatory-hero");
            else setOpen(false);
          }}
        >
          <Mark />
          <span>Trackora</span>
        </Link>
        <nav id="site-navigation" className={`topbar__nav ${open ? "is-open" : ""}`} aria-label="Main navigation">
          {LINKS.map((link) => {
            const active = pathname === link.href || (link.href === "/compare" && pathname.startsWith("/compare"));
            return (
              <Link
                key={link.href}
                className="topbar__link"
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            className="topbar__link topbar__link--menu-only"
            href={isHome ? "#download" : "/#download"}
            onClick={(event) => scrollOnHome(event, "#download")}
          >
            Download
          </Link>
        </nav>
        <div className="topbar__actions">
          <a className="topbar__ghost" href="https://github.com/SamXop123/Trackora" rel="noopener">
            <GitHubGlyph />
            <span>GitHub</span>
          </a>
          <Link
            className="btn btn--primary btn--sm"
            href={isHome ? "#download" : "/#download"}
            onClick={(event) => scrollOnHome(event, "#download")}
          >
            <span>Download</span>
            <DownloadGlyph />
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="topbar__toggle"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="site-navigation"
            onClick={() => setOpen((current) => !current)}
          >
            <span /><span />
          </button>
        </div>
      </header>
      <button
        type="button"
        className={`nav-scrim ${open ? "is-visible" : ""}`}
        aria-label="Close navigation"
        tabIndex={open ? 0 : -1}
        onClick={() => {
          setOpen(false);
          toggleRef.current?.focus();
        }}
      />
    </>
  );
}
