export const SITE_URL = "https://trackora-tracker.vercel.app";
export const REPO_URL = "https://github.com/SamXop123/Trackora";
export const RELEASES_URL = "https://github.com/SamXop123/Trackora/releases";
export const LATEST_WINDOWS_SETUP_URL =
  "https://github.com/SamXop123/Trackora/releases/latest/download/TrackoraSetup.exe";
export const LICENSE_URL = "https://github.com/SamXop123/Trackora/blob/main/LICENSE";
export const AUTHOR_URL = "https://samxop123.xyz";

export type FaqItem = {
  question: string;
  answer: string;
};

export const TRACKORA_FAQS: FaqItem[] = [
  {
    question: "What is Trackora Desktop, and how is it different from other Trackora apps?",
    answer:
      "Trackora Desktop (trackora-tracker.vercel.app) is a free, 100% offline screen time and application usage tracker for Windows 10/11, Fedora GNOME Wayland, and Linux Mint. It runs locally on your computer and is completely unrelated to freelancer invoicing tools (trackora.io), GPS fleet tracking, mobile expense apps, or habit apps sharing the Trackora name.",
  },
  {
    question: "Is Trackora free?",
    answer:
      "Yes. Trackora is 100% free to download and use with no subscription, no ads, and no paid tiers. Its source code is publicly viewable on GitHub for transparency, and community forks and pull requests are welcome under the Trackora Proprietary Source License (rebranding or publishing modified third-party distributions is prohibited).",
  },
  {
    question: "Does Trackora send my screen time or window titles to the cloud?",
    answer:
      "Never. Trackora has zero telemetry, zero cloud sync, and zero login requirements. Every session, window title, and chart stays strictly inside a local database file on your computer, backed up locally for 7 days and exportable to JSON anytime.",
  },
  {
    question: "How does Trackora work on Linux GNOME Wayland?",
    answer:
      "Most screen time trackers fail on Wayland because Wayland blocks background apps from reading active windows. Trackora solves this out of the box by bundling its own native GNOME integration during install, so Fedora and Ubuntu Wayland users get seamless tracking with zero manual workarounds.",
  },
  {
    question: "Does Trackora support Linux Mint and Windows 11?",
    answer:
      "Yes. On Windows 10 and 11, Trackora installs cleanly with a dark system tray and accurately tracks desktop programs as well as Windows Store apps like WhatsApp, OneNote, and Photos. On Linux Mint (Cinnamon, MATE, XFCE) and Ubuntu, Trackora ships a standalone .deb package that works right away.",
  },
  {
    question: "Why choose Trackora over ActivityWatch or RescueTime?",
    answer:
      "Unlike RescueTime, Trackora is completely free and keeps every activity record offline with zero cloud servers. Compared to ActivityWatch, Trackora delivers a polished native desktop interface (Dashboard, Today/Yesterday Timeline, Monthly Calendar, App Deep-Dive), instant multi-month report loading, and out-of-the-box GNOME Wayland support without hunting for third-party plugins.",
  },
  {
    question: "Can I pause tracking, exclude private apps, or export my data?",
    answer:
      "Yes. You can pause tracking for a set duration or until resumed from Settings or the Windows system tray, exclude specific apps from being recorded, create manual or automatic daily backups, export/import sessions in JSON, reset today's logs, or wipe your history completely.",
  },
  {
    question: "Will Trackora slow down my laptop or battery?",
    answer:
      "No. Trackora runs quietly in the background with minimal footprint, loads 90-day reports in milliseconds, and automatically pauses counting whenever your computer is idle, locked, or asleep.",
  },
];

export type ComparisonSpec = {
  slug: "activitywatch" | "rescuetime" | "manictime";
  competitor: string;
  headline: string;
  metaDescription: string;
  summary: string;
  whyTrackoraWins: string[];
  competitorNote: string;
  rows: { feature: string; trackora: string; competitor: string }[];
};

export const COMPARISONS: Record<ComparisonSpec["slug"], ComparisonSpec> = {
  activitywatch: {
    slug: "activitywatch",
    competitor: "ActivityWatch",
    headline: "Trackora vs ActivityWatch",
    metaDescription:
      "Compare Trackora Desktop and ActivityWatch: see why Trackora offers a cleaner native UI, effortless GNOME Wayland support, instant 90-day reports, and richer built-in analytics.",
    summary:
      "While ActivityWatch pioneered local time tracking with a basic browser-hosted interface, Trackora Desktop elevates the entire experience into a fast, cohesive native desktop app. You get effortless GNOME Wayland and Windows 11 tracking, Monthly Calendars, Today/Yesterday Timelines, and App Deep-Dives out of the box — with zero setup friction and the same 100% offline privacy.",
    whyTrackoraWins: [
      "Polished native desktop app instead of a dated localhost browser tab — crisp dark UI, high-DPI clarity, and Windows tray controls.",
      "Works on Fedora GNOME Wayland right out of the box without searching for third-party watcher extensions.",
      "Richer built-in views: Monthly Usage Calendar, Today/Yesterday Timeline replay, and single-app Deep-Dive breakdowns included.",
      "Sub-second 30-to-90-day analytics and automatic 7-day rolling local backups built straight into Settings.",
    ],
    competitorNote:
      "ActivityWatch may still appeal if you specifically require an OSI open-source (MPL-2.0) license for building your own derivative software or rely on its dedicated browser URL extensions.",
    rows: [
      { feature: "Pricing", trackora: "100% Free", competitor: "100% Free" },
      { feature: "Privacy & Cloud", trackora: "100% Offline SQLite (Zero Telemetry)", competitor: "100% Offline Local Storage" },
      { feature: "User Interface", trackora: "Modern native dark-mode desktop app", competitor: "Basic localhost web browser tab" },
      { feature: "GNOME Wayland Setup", trackora: "Built-in & automatic on install", competitor: "Requires separate 3rd-party watcher" },
      { feature: "Built-in Views", trackora: "Dashboard, Timeline, Calendar, Apps, Deep-Dive, Insights, Reports", competitor: "Basic Timeline, Activity & Category view" },
      { feature: "90-Day Report Speed", trackora: "Instant (~3 ms queries)", competitor: "Slower as history grows" },
      { feature: "Windows & Mint Packaging", trackora: "Native .exe installer & standalone .deb / .rpm", competitor: "Installer / AppImage + manual tweaks" },
      { feature: "Data Safety", trackora: "Automated 7-day rolling backups + JSON export/import", competitor: "Manual JSON export" },
    ],
  },
  rescuetime: {
    slug: "rescuetime",
    competitor: "RescueTime",
    headline: "Trackora vs RescueTime",
    metaDescription:
      "Compare Trackora Desktop and RescueTime: get automatic screen time tracking, timelines, and monthly insights for $0 with 100% offline privacy on Windows and Linux.",
    summary:
      "RescueTime locks key analytics behind recurring monthly subscriptions and uploads every window title you open to remote cloud servers. Trackora Desktop gives you automatic screen time tracking, timelines, calendars, and insights completely free while keeping 100% of your history private on your own computer.",
    whyTrackoraWins: [
      "$0 forever — no trials, no subscriptions, and no paywalled reports.",
      "Zero accounts and zero cloud uploads: confidential project names, client files, and browsing stay strictly on your machine.",
      "First-class desktop support across Windows 10/11, Fedora GNOME Wayland, and Linux Mint.",
      "Full ownership: 1-click Pause, App Exclusions, 7-day rolling backups, and instant database wipe.",
    ],
    competitorNote:
      "RescueTime is aimed at users who want cross-device mobile cloud sync and paid hosted coaching dashboards.",
    rows: [
      { feature: "Price", trackora: "Free forever ($0)", competitor: "Paid monthly subscription" },
      { feature: "Account Required", trackora: "No account needed", competitor: "Mandatory sign-up" },
      { feature: "Data Privacy", trackora: "100% local on your computer", competitor: "Uploaded to cloud servers" },
      { feature: "Linux Support", trackora: "Native Fedora Wayland & Linux Mint", competitor: "Limited desktop support" },
      { feature: "Data Control", trackora: "Local backups, JSON export/import & wipe", competitor: "Tied to cloud account" },
    ],
  },
  manictime: {
    slug: "manictime",
    competitor: "ManicTime",
    headline: "Trackora vs ManicTime",
    metaDescription:
      "Compare Trackora Desktop vs ManicTime: a free, modern, privacy-first alternative for Windows 11, Fedora GNOME Wayland, and Linux Mint.",
    summary:
      "ManicTime is a veteran Windows tracker whose deep analytics, long-range reports, and advanced tools require a paid Pro license. Trackora Desktop delivers a cleaner, modern dark UI, full historical calendars, App Deep-Dives, and native Linux + Windows support completely free — with publicly inspectable source code.",
    whyTrackoraWins: [
      "Every feature — Monthly Calendar, 90-day Reports, Insights, and App Deep-Dive — is 100% free with no Pro upgrade wall.",
      "Clean, distraction-free modern dark interface built for clarity instead of dense legacy spreadsheets.",
      "Native packages for Windows 10/11, Fedora GNOME Wayland, and Linux Mint.",
      "Publicly inspectable source code on GitHub so you can verify zero telemetry yourself.",
    ],
    competitorNote:
      "ManicTime fits enterprise billing teams that need paid server sync and automated screenshot capture for client invoicing.",
    rows: [
      { feature: "Full Analytics Cost", trackora: "100% Free", competitor: "Paid Pro license required" },
      { feature: "Design & Readability", trackora: "Modern dark desktop interface", competitor: "Legacy Windows utility layout" },
      { feature: "Source Transparency", trackora: "Publicly inspectable on GitHub", competitor: "Closed source" },
      { feature: "Linux Desktop Support", trackora: "Native Fedora RPM & Linux Mint .deb", competitor: "Requires paid extensions / setup" },
      { feature: "Backups & Portability", trackora: "Auto 7-day rolling SQLite + JSON", competitor: "Local DB (Pro for advanced sync)" },
    ],
  },
};

export type ReleaseEntry = {
  version: string;
  date: string;
  title: string;
  highlights: string[];
};

export const RELEASES: ReleaseEntry[] = [
  {
    version: "2.4.0",
    date: "2026-12-02",
    title: "App Deep-Dive Modal, Yesterday Timeline & Full Backup / JSON Portability",
    highlights: [
      "Added single-app Deep-Dive Modal showing exact window titles, 7-day trend, 24-hour peak hours, category overrides, and 1-click exclusions.",
      "Added Today / Yesterday segmented filter pills on the Timeline page with synchronized session summaries.",
      "Added 1-click Database Backup, Export JSON, Import JSON, and automated 24-hour rolling 7-day backups.",
      "Added live Polling Interval updates (1s–10s), Minimize-to-Tray preference respect, and smooth Linux source installation.",
    ],
  },
  {
    version: "2.3.0",
    date: "2026-10-23",
    title: "Monthly Calendar View & Usage Intensity Tiers",
    highlights: [
      "Introduced 7-column Monthly Calendar with daily activity intensity tiers and interactive day drill-down panels.",
      "Streamlined sidebar navigation to prioritize Dashboard, Timeline, Calendar, Applications, Insights, Reports, and Settings.",
    ],
  },
  {
    version: "2.2.1",
    date: "2026-09-04",
    title: "Windows Store App Attribution & Linux App Icon Resolution",
    highlights: [
      "Improved Windows Store app detection so WhatsApp, OneNote, Calculator, and Photos appear with accurate names and crisp icons.",
      "Added dynamic desktop icon resolution on Linux for Flatpak apps and custom launchers.",
    ],
  },
  {
    version: "2.2.0",
    date: "2026-08-15",
    title: "Instant Analytics Engine, Pause Tracking & Installer Safety",
    highlights: [
      "Rebuilt analytics engine to load 30-day and 90-day reports in milliseconds instead of several seconds.",
      "Moved Windows app icon loading into the background for zero-lag scrolling.",
      "Added global Pause Tracking, Excluded Applications selector, Wipe Database fixes, and crisp High-DPI display scaling.",
    ],
  },
  {
    version: "2.1.0",
    date: "2026-08-02",
    title: "Timeline Pagination & System Tray Polish",
    highlights: [
      "Added paginated Timeline feeds, instant icon caching, and enhanced Windows System Tray focus behavior.",
    ],
  },
  {
    version: "2.0.0",
    date: "2026-07-28",
    title: "Windows 10/11 Native Release & Installer",
    highlights: [
      "Expanded Trackora from Linux GNOME Wayland to Windows 10 and Windows 11 with single-instance protection, startup toggle, and TrackoraSetup.exe.",
    ],
  },
];
