import type { Metadata } from "next";
import Link from "next/link";
import SubpageShell from "@/components/seo/SubpageShell";
import { SITE_URL, TRACKORA_FAQS } from "@/lib/trackora-data";

export const metadata: Metadata = {
  title: "FAQ & Disambiguation — Trackora Desktop Screen Time Tracker",
  description:
    "Answers about Trackora Desktop: Windows 11, Fedora GNOME Wayland, Linux Mint X11, local SQLite privacy, source-available licensing, and disambiguation from unrelated Trackora apps.",
  alternates: { canonical: `${SITE_URL}/faq` },
  keywords: [
    "Trackora FAQ",
    "Trackora Desktop vs trackora.io",
    "Trackora screen time license",
    "GNOME Wayland screen time FAQ",
  ],
};

export default function FaqPage() {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: TRACKORA_FAQS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <SubpageShell
      kicker="FAQ & Clarity"
      title="Frequently Asked Questions About Trackora Desktop"
      description="Clear answers on Windows and Linux support, local SQLite storage, source-available contributions, and how Trackora Desktop differs from other services sharing the Trackora name."
      crumbs={[{ label: "FAQ", href: "/faq" }]}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }}
      />

      <section className="seo-section">
        <div className="faq-grid">
          {TRACKORA_FAQS.map((item) => (
            <article key={item.question} className="faq-card">
              <h3>{item.question}</h3>
              <p>{item.answer}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="seo-section">
        <h2>Explore Platform Guides</h2>
        <p>
          Looking for setup commands? Visit the{" "}
          <Link className="inline-accent-link" href="/windows">Windows 10 &amp; 11 guide</Link> or{" "}
          <Link className="inline-accent-link" href="/linux">Fedora &amp; Linux Mint setup guide</Link>.
        </p>
      </section>
    </SubpageShell>
  );
}
