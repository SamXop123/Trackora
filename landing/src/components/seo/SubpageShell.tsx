import Link from "next/link";
import SiteHeader from "@/components/navigation/SiteHeader";
import SiteFooter from "@/components/navigation/SiteFooter";
import { LATEST_WINDOWS_SETUP_URL, RELEASES_URL, SITE_URL } from "@/lib/trackora-data";

type Crumb = {
  label: string;
  href: string;
};

export default function SubpageShell({
  kicker,
  title,
  description,
  crumbs,
  children,
}: {
  kicker: string;
  title: string;
  description: string;
  crumbs: Crumb[];
  children: React.ReactNode;
}) {
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      ...crumbs.map((c, idx) => ({
        "@type": "ListItem",
        position: idx + 2,
        name: c.label,
        item: `${SITE_URL}${c.href}`,
      })),
    ],
  };

  return (
    <main className="landing-shell seo-subpage">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c") }}
      />
      <SiteHeader />
      <div className="seo-wrap">
        <nav className="seo-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Trackora Desktop</Link>
          {crumbs.map((c) => (
            <span key={c.href}>
              <i aria-hidden="true">/</i>
              <Link href={c.href}>{c.label}</Link>
            </span>
          ))}
        </nav>

        <header className="seo-hero">
          <p className="sx-head__index">
            <span>{kicker}</span>
          </p>
          <h1>{title}</h1>
          <p className="seo-hero__lede">{description}</p>
          <div className="seo-hero__actions">
            <a className="btn btn--primary" href={LATEST_WINDOWS_SETUP_URL} rel="noopener">
              Download Windows (.exe)
            </a>
            <a className="btn btn--secondary" href="/trackora-2.4.0.rpm" download>
              Fedora RPM (.rpm)
            </a>
            <a className="btn btn--secondary" href={RELEASES_URL} rel="noopener">
              Linux Mint (.deb) &amp; Releases
            </a>
          </div>
        </header>

        <div className="seo-content">{children}</div>
      </div>
      <SiteFooter />
    </main>
  );
}
