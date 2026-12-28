import type { Metadata } from "next";
import Link from "next/link";
import SubpageShell from "@/components/seo/SubpageShell";
import { REPO_URL, SITE_URL } from "@/lib/trackora-data";

export const metadata: Metadata = {
  title: "Local-First Privacy, Offline Storage & Automatic Backups",
  description:
    "How Trackora Desktop keeps screen time, window titles, and app analytics 100% offline on your computer with zero telemetry, zero accounts, 7-day rolling backups, and JSON export.",
  alternates: { canonical: `${SITE_URL}/privacy` },
  keywords: [
    "offline screen time tracker",
    "private activity tracker",
    "no telemetry screen time app",
    "privacy first productivity tracker",
  ],
};

export default function PrivacyPage() {
  return (
    <SubpageShell
      kicker="Privacy Architecture"
      title="100% Offline Screen Time Storage. Zero Cloud, Zero Telemetry."
      description="Your active window titles reveal client names, code repositories, and private work. Trackora Desktop treats that history as strictly yours — never opening cloud connections, never requiring logins, and letting you inspect the source code on GitHub."
      crumbs={[{ label: "Privacy Architecture", href: "/privacy" }]}
    >
      <section className="seo-section">
        <h2>Four Hard Privacy Guarantees</h2>
        <div className="seo-cards">
          <article className="seo-card">
            <h3>1. Pure Local Storage</h3>
            <p>
              Every session writes directly to a local database file (`trackora.db`) on your own hard drive — never uploaded anywhere.
            </p>
          </article>
          <article className="seo-card">
            <h3>2. Zero Telemetry or Accounts</h3>
            <p>
              Trackora has no sign-up screen, no background analytics SDK, and no remote servers. What happens on your computer stays on your computer.
            </p>
          </article>
          <article className="seo-card">
            <h3>3. Automated 7-Day Rolling Backups</h3>
            <p>
              Trackora automatically saves daily local recovery snapshots alongside startup safety copies so your history stays protected across updates or sudden shutdowns.
            </p>
          </article>
          <article className="seo-card">
            <h3>4. Complete Control &amp; Portability</h3>
            <p>
              Pause tracking anytime, exclude sensitive apps instantly, export or import your history in JSON, reset today, or permanently wipe your database in one click.
            </p>
          </article>
        </div>
      </section>

      <section className="seo-section">
        <h2>Inspectable Source &amp; Licensing Clarity</h2>
        <p>
          Privacy claims should be verifiable rather than trusted blindly. Trackora&apos;s codebase is publicly viewable on{" "}
          <a className="inline-accent-link" href={REPO_URL} rel="noopener">GitHub</a> so anyone can verify zero telemetry, fork the repo, and contribute pull requests under the Trackora Proprietary Source License (rebranding or publishing modified third-party builds is prohibited).
        </p>
        <p>
          Compare Trackora&apos;s offline guarantees against cloud trackers in{" "}
          <Link className="inline-accent-link" href="/compare/rescuetime">Trackora vs RescueTime</Link>.
        </p>
      </section>
    </SubpageShell>
  );
}
