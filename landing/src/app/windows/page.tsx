import type { Metadata } from "next";
import Link from "next/link";
import SubpageShell from "@/components/seo/SubpageShell";
import { RELEASES_URL, SITE_URL } from "@/lib/trackora-data";

export const metadata: Metadata = {
  title: "Screen Time Tracker for Windows 10 & 11 (Free & 100% Offline)",
  description:
    "Track desktop programs, Windows Store apps, and focus sessions automatically on Windows 10 and Windows 11 with Trackora Desktop. Local storage, fast reports, and zero cloud accounts.",
  alternates: { canonical: `${SITE_URL}/windows` },
  keywords: [
    "Windows 11 screen time tracker",
    "free screen time app Windows 10",
    "offline app usage tracker Windows",
    "Trackora Windows download",
  ],
};

export default function WindowsPage() {
  const howToLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to track screen time offline on Windows 11 with Trackora Desktop",
    description: "Install TrackoraSetup.exe to automatically record app usage and timelines locally on Windows 10 or 11.",
    step: [
      { "@type": "HowToStep", name: "Download TrackoraSetup.exe", text: "Download the Windows 64-bit installer (v2.4.0, 67.7 MB) from Trackora Desktop or GitHub Releases." },
      { "@type": "HowToStep", name: "Run the Windows installer", text: "Launch TrackoraSetup.exe; existing tracking history in %LOCALAPPDATA%\\trackora is preserved automatically across updates." },
      { "@type": "HowToStep", name: "Review Dashboard, Timeline & Calendar", text: "Trackora runs quietly in the Windows system tray and populates daily screen time, Today/Yesterday timelines, and App Deep-Dive insights." },
    ],
  };

  return (
    <SubpageShell
      kicker="Windows 10 & 11"
      title="Free Offline Screen Time Tracker for Windows 10 & 11"
      description="Windows 11 lacks a built-in personal screen time dashboard beyond basic battery stats. Trackora Desktop runs silently in your Windows tray, turning your daily app usage into clean timelines and calendars stored privately on your PC."
      crumbs={[{ label: "Windows Tracker", href: "/windows" }]}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToLd).replace(/</g, "\\u003c") }}
      />

      <section className="seo-section">
        <h2>Built for Real Windows Workflows</h2>
        <div className="seo-cards">
          <article className="seo-card">
            <h3>Desktop &amp; Microsoft Store Apps</h3>
            <p>
              Automatically tracks every desktop program (VS Code, browsers, terminals, creative suites) as well as Windows Store apps like WhatsApp, OneNote, Photos, and Calculator with crisp native icons.
            </p>
          </article>
          <article className="seo-card">
            <h3>Sharp on High-DPI Displays</h3>
            <p>
              Designed with a native dark-mode desktop interface that stays razor-sharp on 1080p, 1440p, and 4K laptop screens with smooth scrolling and instant report switching.
            </p>
          </article>
          <article className="seo-card">
            <h3>Safe Upgrades &amp; Local Backups</h3>
            <p>
              Your activity stays privately on your PC with automatic daily 7-day rolling backups. Updating Trackora preserves your entire history automatically.
            </p>
          </article>
        </div>
      </section>

      <section className="seo-section">
        <h2>Quiet System Tray &amp; Full Control</h2>
        <p>
          Closing Trackora minimizes it silently to the Windows System Tray (adjustable in Settings), where you can pause tracking anytime, inspect Today or Yesterday timelines, or toggle launch on Windows startup. Portable zip builds are also published on{" "}
          <a className="inline-accent-link" href={RELEASES_URL} rel="noopener">GitHub Releases</a>.
        </p>
        <p>
          See why users switch from older trackers in{" "}
          <Link className="inline-accent-link" href="/compare/activitywatch">Trackora vs ActivityWatch</Link> and{" "}
          <Link className="inline-accent-link" href="/compare/manictime">Trackora vs ManicTime</Link>.
        </p>
      </section>
    </SubpageShell>
  );
}
