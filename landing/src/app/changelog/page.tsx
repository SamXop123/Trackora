import type { Metadata } from "next";
import SubpageShell from "@/components/seo/SubpageShell";
import { RELEASES, RELEASES_URL, SITE_URL } from "@/lib/trackora-data";

export const metadata: Metadata = {
  title: "Changelog & Release History (v2.0.0 – v2.4.0)",
  description:
    "Trackora Desktop release notes: App Deep-Dive modal, Today/Yesterday timeline filtering, Monthly Calendar, 3ms O(N) SQLite analytics, Linux Mint X11, and Windows 10/11 support.",
  alternates: { canonical: `${SITE_URL}/changelog` },
  keywords: [
    "Trackora v2.4.0",
    "Trackora changelog",
    "Trackora Desktop release notes",
  ],
};

export default function ChangelogPage() {
  return (
    <SubpageShell
      kicker="Release History"
      title="Trackora Desktop Changelog"
      description="Every release of Trackora Desktop from Windows expansion and ~3 ms epoch analytics through Monthly Calendar, App Deep-Dive, and Today/Yesterday timeline filtering."
      crumbs={[{ label: "Changelog", href: "/changelog" }]}
    >
      <section className="seo-section">
        <div className="seo-cards" style={{ gridTemplateColumns: "1fr" }}>
          {RELEASES.map((rel) => (
            <article key={rel.version} className="seo-card">
              <h3>
                v{rel.version} — {rel.title}{" "}
                <span style={{ color: "var(--fg-3)", fontSize: "13px", fontWeight: 500 }}>({rel.date})</span>
              </h3>
              <ul>
                {rel.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <p style={{ marginTop: 20 }}>
          Full downloadable installers and SHA archives are published on{" "}
          <a className="inline-accent-link" href={RELEASES_URL} rel="noopener">GitHub Releases</a>.
        </p>
      </section>
    </SubpageShell>
  );
}
