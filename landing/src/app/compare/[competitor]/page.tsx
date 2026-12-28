import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SubpageShell from "@/components/seo/SubpageShell";
import { COMPARISONS, ComparisonSpec, SITE_URL } from "@/lib/trackora-data";

type Props = {
  params: Promise<{ competitor: string }>;
};

export function generateStaticParams() {
  return Object.keys(COMPARISONS).map((competitor) => ({ competitor }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { competitor } = await params;
  const spec = COMPARISONS[competitor as ComparisonSpec["slug"]];
  if (!spec) return {};

  return {
    title: `${spec.headline} — Why Trackora Wins for Windows & Linux`,
    description: spec.metaDescription,
    alternates: { canonical: `${SITE_URL}/compare/${spec.slug}` },
    keywords: [
      `${spec.competitor} alternative`,
      `better ${spec.competitor} alternative`,
      `free ${spec.competitor} alternative`,
      spec.headline,
      "Trackora Desktop",
    ],
  };
}

export default async function CompetitorComparePage({ params }: Props) {
  const { competitor } = await params;
  const spec = COMPARISONS[competitor as ComparisonSpec["slug"]];
  if (!spec) notFound();

  const others = Object.values(COMPARISONS).filter((c) => c.slug !== spec.slug);

  return (
    <SubpageShell
      kicker={`Trackora vs ${spec.competitor}`}
      title={`${spec.headline}: A Cleaner, Faster Desktop Experience`}
      description={spec.summary}
      crumbs={[
        { label: "Compare", href: "/compare" },
        { label: spec.competitor, href: `/compare/${spec.slug}` },
      ]}
    >
      <section className="seo-section">
        <h2>Head-to-Head Comparison</h2>
        <div className="seo-table-wrap">
          <table className="seo-table">
            <thead>
              <tr>
                <th>Capability</th>
                <th>Trackora Desktop (v2.4.0)</th>
                <th>{spec.competitor}</th>
              </tr>
            </thead>
            <tbody>
              {spec.rows.map((row) => (
                <tr key={row.feature}>
                  <td><strong>{row.feature}</strong></td>
                  <td><strong style={{ color: "#edf5ff" }}>{row.trackora}</strong></td>
                  <td>{row.competitor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="seo-section">
        <h2>Why Users Choose Trackora Over {spec.competitor}</h2>
        <div className="seo-cards" style={{ gridTemplateColumns: "1fr" }}>
          <article className="seo-card" style={{ borderColor: "rgba(59, 123, 255, 0.35)", background: "rgba(59, 123, 255, 0.06)" }}>
            <h3>Key Advantages of Trackora Desktop</h3>
            <ul>
              {spec.whyTrackoraWins.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </article>
        </div>
        <p style={{ marginTop: 16 }}>{spec.competitorNote}</p>
      </section>

      <section className="seo-section">
        <h2>Other Comparisons</h2>
        <p>
          {others.map((o, idx) => (
            <span key={o.slug}>
              {idx > 0 ? " · " : ""}
              <Link className="inline-accent-link" href={`/compare/${o.slug}`}>
                {o.headline}
              </Link>
            </span>
          ))}
        </p>
      </section>
    </SubpageShell>
  );
}
