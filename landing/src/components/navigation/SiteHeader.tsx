"use client";

import Image from "next/image";
import { MouseEvent, useEffect, useRef, useState } from "react";

const LINKS = [
  { href: "#capture", label: "How it works", sections: ["capture", "replay"] },
  { href: "#patterns", label: "Product", sections: ["patterns"] },
  { href: "#privacy", label: "Privacy", sections: ["privacy"] },
  { href: "#inside-trackora", label: "Architecture", sections: ["inside-trackora"] },
];

function Mark() {
  return <Image className="topbar__logo" src="/trackora_logo.png" alt="" width={24} height={24} priority />;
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
  const [activeHref, setActiveHref] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const hashTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (hashTimer.current !== null) window.clearTimeout(hashTimer.current);
  }, []);

  useEffect(() => {
    const sectionToHref = new Map<string, string>([["observatory-hero", ""]]);
    LINKS.forEach((link) => link.sections.forEach((section) => sectionToHref.set(section, link.href)));
    sectionToHref.set("download", "#download");
    const sections = [...sectionToHref.keys()]
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => Boolean(section));

    let frame = 0;
    const updateHeader = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const nextScrolled = window.scrollY > 28;
        setScrolled((current) => current === nextScrolled ? current : nextScrolled);

        const probe = window.scrollY + window.innerHeight * 0.42;
        let currentHref = "";
        for (const section of sections) {
          if (section.offsetTop <= probe) currentHref = sectionToHref.get(section.id) ?? "";
          else break;
        }
        setActiveHref((current) => current === currentHref ? current : currentHref);
      });
    };

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    window.addEventListener("resize", updateHeader);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateHeader);
      window.removeEventListener("resize", updateHeader);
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

  useEffect(() => {
    if (open) requestAnimationFrame(() => firstLinkRef.current?.focus());
  }, [open]);

  const navigate = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    const target = document.querySelector<HTMLElement>(href);
    if (!target) return;
    event.preventDefault();
    if (hashTimer.current !== null) window.clearTimeout(hashTimer.current);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const headerOffset = document.querySelector<HTMLElement>(".site-header")?.offsetHeight ?? 0;
    const top = target.offsetTop - headerOffset;
    window.scrollTo({ top, behavior: reducedMotion ? "auto" : "smooth" });
    setActiveHref(href === "#observatory-hero" ? "" : href);

    const commitHash = () => {
      if (window.location.hash !== href) window.history.pushState(null, "", href);
      hashTimer.current = null;
    };
    if (reducedMotion) commitHash();
    else hashTimer.current = window.setTimeout(commitHash, 900);

    if (open) {
      setOpen(false);
      requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }));
    }
  };

  return (
    <>
      <header className={`site-header topbar ${scrolled ? "is-scrolled" : ""} ${open ? "is-open" : ""}`}>
        <a className="topbar__brand" href="#observatory-hero" aria-label="Trackora home" onClick={(event) => navigate(event, "#observatory-hero")}>
          <Mark />
          <span>Trackora</span>
        </a>
        <nav id="site-navigation" className={`topbar__nav ${open ? "is-open" : ""}`} aria-label="Main navigation">
          {LINKS.map((link, index) => (
            <a
              key={link.href}
              ref={index === 0 ? firstLinkRef : undefined}
              className="topbar__link"
              href={link.href}
              aria-current={activeHref === link.href ? "location" : undefined}
              onClick={(event) => navigate(event, link.href)}
            >
              {link.label}
            </a>
          ))}
          <a
            className="topbar__link topbar__link--menu-only"
            href="#download"
            aria-current={activeHref === "#download" ? "location" : undefined}
            onClick={(event) => navigate(event, "#download")}
          >
            Download
          </a>
        </nav>
        <div className="topbar__actions">
          <a className="topbar__ghost" href="https://github.com/SamXop123/Trackora" rel="noopener" aria-label="Trackora on GitHub">
            <GitHubGlyph />
            <span>GitHub</span>
          </a>
          <a
            className={`btn btn--primary btn--sm ${activeHref === "#download" ? "is-active" : ""}`}
            href="#download"
            aria-current={activeHref === "#download" ? "location" : undefined}
            onClick={(event) => navigate(event, "#download")}
          >
            <span>Download</span>
            <DownloadGlyph />
          </a>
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