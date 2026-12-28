import type { Metadata } from "next";
import Link from "next/link";
import SubpageShell from "@/components/seo/SubpageShell";
import { COMPARISONS, SITE_URL } from "@/lib/trackora-data";

export const metadata: Metadata = {
  title: "Compare Trackora vs ActivityWatch, RescueTime & ManicTime",
  description:
    "Side-by-side comparisons of Trackora Desktop against ActivityWatch, RescueTime, and ManicTime across offline SQLite privacy, Windows 11, GNOME Wayland, and desktop UI.",
  alternates: { canonical: `${SITE_URL}/compare` },
  keywords: [
    "ActivityWatch alternative",
    "RescueTime alternative offline",
    "ManicTime alternative Linux",
    "Trackora comparisons",
  ],
};

export default function CompareIndexPage() {
  const list = Object.values(COMPARISONS);

  return (
    <SubpageShell
      kicker="Comparisons"
      title="How Trackora Desktop Compares"
      description="Honest feature-by-feature breakdowns comparing Trackora Desktop against popular open-source and commercial screen time trackers across Windows and Linux."
      crumbs={[{ label: "Compare", href: "/compare" }]}
    >
      <section className="seo-section">
        <h2>Head-to-Head Breakdowns</h2>
        <div className="seo-cards">
          {list.map((c) => (
            <article key={c.slug} className="seo-card">
              <h3>{c.headline}</h3>
              <p>{c.summary}</p>
              <p style={{ marginTop: 14 }}>
                <Link className="inline-accent-link" href={`/compare/${c.slug}`}>
                  Read {c.headline} comparison →
                </Link>
              </p>
            </article>
          ))}
        </div>
      </section>
    </SubpageShell>
  );
}
