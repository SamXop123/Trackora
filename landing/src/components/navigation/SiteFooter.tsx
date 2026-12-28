import Image from "next/image";
import Link from "next/link";
import { AUTHOR_URL, LICENSE_URL, RELEASES_URL, REPO_URL } from "@/lib/trackora-data";

export default function SiteFooter() {
  return (
    <footer className="site-footer-rich">
      <div className="site-footer-rich__inner">
        <div className="site-footer-rich__brand">
          <Link className="wordmark wordmark--footer" href="/">
            <Image src="/trackora_logo_sm.png" alt="Trackora Desktop icon" width={24} height={24} />
            <span>Trackora Desktop</span>
          </Link>
          <p>
            Free, 100% offline screen time and application usage tracker for Windows 10/11, Fedora GNOME Wayland, and Linux Mint. Local SQLite storage, zero cloud, source-available on GitHub.
          </p>
        </div>

        <nav className="site-footer-rich__cols" aria-label="Footer navigation">
          <div>
            <h3>Platforms</h3>
            <ul>
              <li><Link href="/windows">Windows 10 &amp; 11 Tracker</Link></li>
              <li><Link href="/linux">Fedora &amp; Linux Mint</Link></li>
              <li><Link href="/privacy">Local SQLite &amp; Privacy</Link></li>
              <li><Link href="/#download">Download v2.4.0</Link></li>
            </ul>
          </div>
          <div>
            <h3>Compare</h3>
            <ul>
              <li><Link href="/compare">All Comparisons</Link></li>
              <li><Link href="/compare/activitywatch">Trackora vs ActivityWatch</Link></li>
              <li><Link href="/compare/rescuetime">Trackora vs RescueTime</Link></li>
              <li><Link href="/compare/manictime">Trackora vs ManicTime</Link></li>
            </ul>
          </div>
          <div>
            <h3>Resources</h3>
            <ul>
              <li><Link href="/faq">FAQ &amp; Disambiguation</Link></li>
              <li><Link href="/changelog">Release Changelog</Link></li>
              <li><a href={REPO_URL} rel="noopener">GitHub Repository</a></li>
              <li><a href={RELEASES_URL} rel="noopener">Releases &amp; .deb / .rpm</a></li>
              <li><a href="/llms.txt">llms.txt</a></li>
              <li><a href={LICENSE_URL} rel="noopener">Proprietary Source License</a></li>
            </ul>
          </div>
        </nav>
      </div>

      <div className="site-footer-rich__bottom">
        <span>Trackora Desktop by <a href={AUTHOR_URL} rel="noopener">Sameer Prajapati (SamXop123)</a></span>
        <span>Not affiliated with trackora.io, trackora.tech, trackora.dev, or trackorapp.in</span>
      </div>
    </footer>
  );
}
