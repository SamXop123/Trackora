import type { Metadata } from "next";
import Link from "next/link";
import SubpageShell from "@/components/seo/SubpageShell";
import { RELEASES_URL, SITE_URL } from "@/lib/trackora-data";

export const metadata: Metadata = {
  title: "Screen Time Tracker for Linux (Fedora GNOME Wayland & Linux Mint)",
  description:
    "Track app usage and screen time natively on Fedora GNOME Wayland and Linux Mint (Cinnamon, MATE, XFCE) with Trackora Desktop. 100% offline storage and zero telemetry.",
  alternates: { canonical: `${SITE_URL}/linux` },
  keywords: [
    "GNOME Wayland screen time tracker",
    "Fedora activity tracker",
    "Linux Mint screen time tracker",
    "Ubuntu app usage tracker Wayland",
    "Trackora RPM deb install",
  ],
};

export default function LinuxPage() {
  return (
    <SubpageShell
      kicker="Fedora · GNOME Wayland · Linux Mint"
      title="Linux Screen Time Tracker for GNOME Wayland & Mint"
      description="Wayland isolates windows so most trackers fail on modern Fedora and Ubuntu desktops. Trackora works cleanly on both GNOME Wayland and Linux Mint (Cinnamon, MATE, XFCE) right after installation — no complicated configuration required."
      crumbs={[{ label: "Linux Tracker", href: "/linux" }]}
    >
      <section className="seo-section">
        <h2>Install on Fedora &amp; GNOME Wayland</h2>
        <p>
          On Fedora Linux (GNOME 45 through 50), Trackora installs as a native RPM package with automatic background startup and built-in GNOME Wayland support — so you don&apos;t have to hunt down third-party window extensions.
        </p>
        <pre className="seo-code">{`sudo dnf install ./trackora-2.4.0.rpm`}</pre>
        <p style={{ marginTop: 14 }}>
          Prefer building from source? Clone the repository on GitHub and run `./install.sh`.
        </p>
      </section>

      <section className="seo-section">
        <h2>Install on Linux Mint, Ubuntu &amp; Debian</h2>
        <p>
          Trackora automatically detects Cinnamon, MATE, XFCE, and Ubuntu sessions, accurately pausing whenever your screen locks or goes idle so breaks never inflate your totals.
        </p>
        <div className="seo-cards">
          <article className="seo-card">
            <h3>Standalone `.deb` Package</h3>
            <p>
              Everything needed is bundled cleanly inside the `.deb` installer so Linux Mint and Ubuntu users get a one-command setup with zero dependency headaches. Grab it from{" "}
              <a className="inline-accent-link" href={RELEASES_URL} rel="noopener">GitHub Releases</a>.
            </p>
            <pre className="seo-code">{`sudo apt install ./trackora_*.deb`}</pre>
          </article>
          <article className="seo-card">
            <h3>Docker Option</h3>
            <p>Prefer running inside a container on Linux?</p>
            <pre className="seo-code">{`xhost +local:docker\ndocker compose up --build -d`}</pre>
          </article>
        </div>
      </section>

      <section className="seo-section">
        <h2>Seamless Desktop Experience</h2>
        <p>
          Whether you run Fedora Workstation or Linux Mint, you get the exact same dark-mode Dashboard, Today/Yesterday Timeline, Monthly Calendar, App Deep-Dive modal, and private local history. See{" "}
          <Link className="inline-accent-link" href="/compare/activitywatch">how Trackora outperforms ActivityWatch</Link> on Linux.
        </p>
      </section>
    </SubpageShell>
  );
}
