import Image from "next/image";
import Hero from "@/components/hero/Hero";
import RevealController from "@/components/hero/RevealController";
import ArchitectureExplorer from "@/components/story/ArchitectureExplorer";
import CaptureDemo from "@/components/story/CaptureDemo";
import DayTimeline from "@/components/story/DayTimeline";
import TrackoraDemo from "@/components/demo/TrackoraDemo";
import SiteHeader from "@/components/navigation/SiteHeader";
import { LATEST_WINDOWS_SETUP_URL } from "@/lib/trackora-data";

function TrackoraMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`brand-mark ${compact ? "brand-mark--compact" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 42 42" role="presentation">
        <defs>
          <linearGradient id="trackora-mark-gradient" x1="7" y1="34" x2="35" y2="8" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3578ff" />
            <stop offset="1" stopColor="#27e0ff" />
          </linearGradient>
        </defs>
        <ellipse cx="21" cy="21" rx="17" ry="8.6" transform="rotate(-23 21 21)" fill="none" stroke="url(#trackora-mark-gradient)" strokeWidth="2.3" />
        <path d="M10 25.2c1.8-9.4 7.2-15.6 14.2-16.8 4.6-.8 8.2.9 9.7 4.1" fill="none" stroke="url(#trackora-mark-gradient)" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M15.4 28.4l2.1-6.2 3.2 3.3 4.4-9.1" fill="none" stroke="url(#trackora-mark-gradient)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="33.4" cy="12.2" r="2.25" fill="#29ddff" />
      </svg>
    </span>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true">
      <path d="M3 9h11M10 5l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SectionIndex({ number, label }: { number: string; label: string }) {
  return <div className="section-index"><span>{number}</span><i /><strong>{label}</strong></div>;
}


export default function Home() {
  return (
    <main className="landing-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>

      <SiteHeader />

      <Hero />
      <RevealController />
      <section id="capture" className="story-section sx sx--capture" aria-labelledby="capture-title">
        <div className="sx__frame">
          <header className="sx-head" data-reveal>
            <div>
              <p className="sx-head__index"><span>01</span>How it works</p>
              <h2 id="capture-title">You work.{" "}<br />Trackora keeps the record.</h2>
            </div>
            <p>Use your computer exactly as you normally do. Trackora notices which window has focus and turns every change into a clean session. There are no timers to start or stop.</p>
          </header>
          <div data-reveal><CaptureDemo /></div>
        </div>
      </section>
      <section id="replay" className="story-section sx sx--replay" aria-labelledby="replay-title">
        <div className="sx__frame">
          <header className="sx-head" data-reveal>
            <div>
              <p className="sx-head__index"><span>02</span>Replay your day</p>
              <h2 id="replay-title">Every hour, in the order{" "}<br />it actually happened.</h2>
            </div>
            <p>A total tells you how much. A timeline shows when focus started, what interrupted it and where the afternoon went. Hover a session to inspect it, click to pin it, or use the arrow keys.</p>
          </header>
          <div data-reveal><DayTimeline /></div>
        </div>
      </section>
      <section id="patterns" className="story-section sx sx--product" aria-labelledby="patterns-title">
        <div className="sx__frame">
          <header className="sx-head" data-reveal>
            <div>
              <p className="sx-head__index"><span>03</span>Try the app</p>
              <h2 id="patterns-title">See the patterns{" "}<br />you couldn&apos;t see.</h2>
            </div>
            <p>This is Trackora running in your browser. Move through the dashboard, timeline, calendar and reports the way you would on your own desktop. Everything here uses sample data.</p>
          </header>
          <div data-reveal><TrackoraDemo /></div>
        </div>
      </section>

      <section id="privacy" className="story-section sx sx--privacy" aria-labelledby="privacy-title">
        <div className="sx__frame">
          <header className="sx-head" data-reveal>
            <div>
              <p className="sx-head__index"><span>04</span>Privacy</p>
              <h2 id="privacy-title">Your history stays{" "}<br />on your computer.</h2>
            </div>
            <p>The Trackora desktop app keeps activity history in a local SQLite database. No Trackora account is required, and application history is not sent to a Trackora cloud.</p>
          </header>
          <div className="pv" data-reveal>
            <div className="pv-device" aria-label="Everything inside your computer">
              <div className="pv-device__head">
                <span><i aria-hidden="true" />Your computer</span>
                <span>Device boundary</span>
              </div>
              <div className="pv-flow">
                <div className="pv-col">
                  <div className="pv-node">
                    <div className="pv-node__icon pv-node__icon--app"><Image src="/trackora_logo.png" alt="" width={28} height={28} /></div>
                    <div><strong>Trackora</strong><span>Tracker and dashboard, running locally</span></div>
                  </div>
                  <div className="pv-note"><strong>No account</strong><p>Open the application without creating a Trackora identity.</p></div>
                </div>
                <div className="pv-link" aria-hidden="true"><span>sessions</span><i /></div>
                <div className="pv-col">
                  <div className="pv-node pv-node--db">
                    <div className="pv-node__icon pv-node__icon--db" aria-hidden="true">
                      <svg viewBox="0 0 24 24"><ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
                    </div>
                    <div><strong>trackora.db</strong><span>SQLite, in your local data folder</span></div>
                  </div>
                  <div className="pv-table" aria-hidden="true">
                    <div><span>app</span><span>start</span><span>duration</span></div>
                    <div><span>VS Code</span><span>03:56</span><span>56m</span></div>
                    <div><span>Terminal</span><span>03:52</span><span>4m</span></div>
                    <div><span>Chrome</span><span>03:34</span><span>17m</span></div>
                  </div>
                  <div className="pv-note"><strong>Local storage</strong><p>Activity remains in a SQLite file on your computer.</p></div>
                </div>
                <div className="pv-link" aria-hidden="true"><span>copies</span><i /></div>
                <div className="pv-col">
                  <div className="pv-node">
                    <div className="pv-node__icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24"><path d="M5 7.5h14v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-11ZM3.5 4h17v3.5h-17zM10 11.5h4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /></svg>
                    </div>
                    <div><strong>Local backups</strong><span>Daily copies, kept on the same device</span></div>
                  </div>
                  <div className="pv-files" aria-hidden="true">
                    <span>trackora_daily_backup_*.db</span>
                    <span>trackora_auto_backup.db</span>
                  </div>
                  <div className="pv-note"><strong>Backups stay local</strong><p>Automatic copies are written to a backup folder on the same device.</p></div>
                </div>
              </div>
              <div className="pv-controls">
                <div><strong>Your controls</strong><p>Everything Trackora records can be managed from Settings.</p></div>
                <ul aria-label="Data controls in Trackora">
                  <li>Pause tracking</li><li>Exclude apps</li><li>Back up</li><li>Export to JSON</li><li>Delete history</li>
                </ul>
              </div>
            </div>
            <div className="pv-outside" aria-label="No Trackora cloud">
              <div className="pv-outside__line" aria-hidden="true"><i /></div>
              <div className="pv-cloud">
                <span>Outside your computer</span>
                <strong>No Trackora cloud</strong>
                <p>No sign-in and no upload of application history.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section id="inside-trackora" className="story-section architecture-section" aria-labelledby="architecture-title">
        <div className="section-frame section-frame--wide">
          <SectionIndex number="05" label="INSIDE TRACKORA" />
          <div className="chapter-heading chapter-heading--split" data-reveal>
            <div><p className="chapter-kicker">FIVE QUIET LAYERS</p><h2 id="architecture-title">Simple on the surface.<br /><em>Thoughtful underneath.</em></h2></div>
            <p>Trackora separates observation, session logic, storage, analytics and interface into a local pipeline. Explore the user-facing story or switch to the technical view.</p>
          </div>
          <div data-reveal><ArchitectureExplorer /></div>
        </div>
      </section>

      <section id="download" className="story-section sx sx--download" aria-labelledby="download-title">
        <div className="sx__frame">
          <header className="dl-head" data-reveal>
            <p className="sx-head__index"><span>06</span>Download</p>
            <h2 id="download-title">Make your time visible.</h2>
            <p>Free and open source. Install Trackora, use your computer normally, and come back when you want to see where the day went.</p>
          </header>
          <div className="dl-grid" data-reveal>
            <article className="dl-card dl-card--windows" aria-labelledby="dl-windows">
              <div className="dl-card__head">
                <span className="dl-card__os" aria-hidden="true">
                  <svg viewBox="0 0 16 16"><path fill="currentColor" d="M1.5 2.9 6.9 2.2v5.2H1.5V2.9Zm6.2-.8L14.5 1v6.4H7.7V2.1ZM1.5 8.2h5.4v5.2l-5.4-.7V8.2Zm6.2 0h6.8V15l-6.8-.9V8.2Z" /></svg>
                </span>
                <div><h3 id="dl-windows">Windows</h3><p>Windows 10 and Windows 11</p></div>
                <span className="dl-card__tag">Installer</span>
              </div>
              <dl className="dl-specs">
                <div><dt>Version</dt><dd>2.4.0</dd></div>
                <div><dt>Package</dt><dd>.exe setup</dd></div>
                <div><dt>Size</dt><dd>~51 MB</dd></div>
              </dl>
              <div className="dl-card__actions">
                <a className="btn btn--primary btn--block" href={LATEST_WINDOWS_SETUP_URL} rel="noopener">
                  <span>Download for Windows</span>
                  <svg className="btn__trail" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v9M4.5 8.5 8 12l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </a>
                <span className="dl-card__file">TrackoraSetup.exe</span>
              </div>
            </article>
            <article className="dl-card dl-card--fedora" aria-labelledby="dl-fedora">
              <div className="dl-card__head">
                <span className="dl-card__os dl-card__os--fedora" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M10.2 17.5v-6.3a2.7 2.7 0 0 1 2.7-2.7h.6M8 12.2h6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                </span>
                <div><h3 id="dl-fedora">Fedora Linux</h3><p>GNOME 45 or later on Wayland</p></div>
                <span className="dl-card__tag">RPM</span>
              </div>
              <dl className="dl-specs">
                <div><dt>Version</dt><dd>2.4.0</dd></div>
                <div><dt>Package</dt><dd>.rpm, noarch</dd></div>
                <div><dt>Size</dt><dd>6.7 MB</dd></div>
              </dl>
              <div className="dl-card__actions">
                <a className="btn btn--accent btn--block" href="/trackora-2.4.0.rpm" download>
                  <span>Download RPM</span>
                  <svg className="btn__trail" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v9M4.5 8.5 8 12l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </a>
                <a className="dl-card__alt" href="/trackora-2.4.0.tar.gz" download>Source tarball, 9.1 MB</a>
              </div>
            </article>
          </div>
          <nav className="dl-links" aria-label="More resources" data-reveal>
            <a href="https://github.com/SamXop123/Trackora" rel="noopener">GitHub repository <ArrowIcon /></a>
            <a href="https://github.com/SamXop123/Trackora/blob/main/README.md" rel="noopener">Installation guide <ArrowIcon /></a>
            <a href="/llms-full.txt">Technical product notes <ArrowIcon /></a>
          </nav>
        </div>
      </section>
      <footer className="site-footer">
        <a className="wordmark wordmark--footer" href="#observatory-hero"><TrackoraMark compact /><span>Trackora</span></a>
        <span>Private time intelligence for the desktop.</span>
        <a href="https://github.com/SamXop123/Trackora">Source &amp; documentation</a>
      </footer>
    </main>
  );
}
