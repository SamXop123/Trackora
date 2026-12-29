import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Inter, JetBrains_Mono, Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import "@/components/demo/demo.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl = "https://trackora-tracker.vercel.app";

export const viewport: Viewport = {
  themeColor: "#03060b",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Trackora — Free Local-First Screen Time & Activity Tracker (Windows & Linux)",
    template: "%s | Trackora Desktop",
  },
  description:
    "Trackora is a free, 100% offline desktop screen time and application usage tracker for Windows 10/11, Fedora GNOME Wayland, and Linux Mint. Local SQLite storage, timelines, calendars, and zero telemetry.",
  keywords: [
    "Trackora",
    "Trackora Desktop",
    "Trackora screen time",
    "Trackora activity tracker",
    "desktop screen time tracker",
    "Windows 11 screen time tracker",
    "GNOME Wayland screen time tracker",
    "Fedora activity tracker",
    "Linux Mint screen time tracker",
    "local-first productivity tracker",
    "offline ActivityWatch alternative",
    "private RescueTime alternative",
    "ManicTime alternative Linux",
    "SQLite application usage monitor",
  ],
  authors: [{ name: "Sameer Prajapati (SamXop123)", url: "https://samxop123.xyz" }],
  creator: "Sameer Prajapati (SamXop123)",
  publisher: "Trackora Desktop",
  applicationName: "Trackora",
  alternates: { canonical: siteUrl },
  openGraph: {
    title: "Trackora — Free Local-First Screen Time & Activity Tracker",
    description:
      "Automatic application usage tracking, chronological timelines, monthly calendars, and ~3ms local SQLite analytics for Windows 10/11 and Linux. Zero cloud, zero telemetry.",
    url: siteUrl,
    siteName: "Trackora Desktop",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Trackora Desktop — local-first screen time and application usage tracker for Windows and Linux",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Trackora — Free Local-First Screen Time & Activity Tracker",
    description:
      "100% offline screen time, timelines, and app usage analytics for Windows 10/11, Fedora GNOME Wayland, and Linux Mint.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: { google: "google2b4b3deddceb3809" },
  category: "technology",
  icons: {
    icon: "/icon.png",
    shortcut: "/icon.png",
    apple: "/apple-touch-icon.png",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": `${siteUrl}/#software`,
      name: "Trackora",
      alternateName: ["Trackora Desktop", "Trackora Screen Time Tracker", "Trackora Activity Tracker"],
      applicationCategory: "ProductivityApplication",
      applicationSubCategory: "Desktop Screen Time and Application Activity Tracker",
      operatingSystem:
        "Windows 10, Windows 11, Fedora Linux (GNOME Wayland 45-50), Linux Mint (X11 Cinnamon, MATE, XFCE), Ubuntu Linux",
      softwareVersion: "2.4.0",
      dateModified: "2026-12-02",
      isAccessibleForFree: true,
      description:
        "Trackora is a free, local-first desktop screen time and application activity tracker for Windows and Linux. It records focused applications in a local SQLite database with chronological timelines, monthly calendars, app deep-dives, and automated backups — without accounts, cloud upload, or telemetry.",
      disambiguatingDescription:
        "Trackora Desktop by SamXop123 is an offline Windows and Linux screen time and application usage monitor stored locally in SQLite; it is distinct from web-based freelancer billing, GPS fleet tracking, or personal finance apps sharing the Trackora name.",
      url: siteUrl,
      mainEntityOfPage: siteUrl,
      downloadUrl: [
        "https://github.com/SamXop123/Trackora/releases/latest/download/TrackoraSetup.exe",
        `${siteUrl}/trackora-2.4.0.rpm`,
        `${siteUrl}/trackora-2.4.0.tar.gz`,
        "https://github.com/SamXop123/Trackora/releases",
      ],
      installUrl: `${siteUrl}/#download`,
      releaseNotes: `${siteUrl}/changelog`,
      softwareHelp: `${siteUrl}/faq`,
      image: `${siteUrl}/og-image.png`,
      screenshot: [
        `${siteUrl}/product/dashboard-day.png`,
        `${siteUrl}/product/dashboard-week.png`,
        `${siteUrl}/product/timeline.png`,
        `${siteUrl}/product/applications.png`,
        `${siteUrl}/product/insights.png`,
        `${siteUrl}/product/reports-monthly.png`,
      ],
      license: "https://github.com/SamXop123/Trackora/blob/main/LICENSE",
      sameAs: [
        "https://github.com/SamXop123/Trackora",
        "https://samxop123.xyz",
      ],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
      },
      featureList: [
        "Passive active-application and window-focus tracking without manual timers",
        "100% local SQLite storage with zero telemetry and zero account requirements",
        "Native Win32 foreground tracking for Windows 10 and Windows 11 with system tray",
        "GNOME Wayland 45-50 Shell observer over DBus for Fedora and Ubuntu",
        "Native X11 libX11 and libXss backend for Linux Mint Cinnamon, MATE, and XFCE",
        "Chronological Today and Yesterday activity timeline with consecutive-session merging",
        "Monthly Calendar view, Focus Insights, Reports, and App Deep-Dive modal",
        "O(N) floating-point epoch analytics (~3ms for 30-day and 90-day queries)",
        "Idle, screen lock, and sleep awareness plus Pause Tracking and Excluded Apps",
        "Automated 7-day rolling SQLite backups plus JSON export and import",
      ],
      author: {
        "@id": `${siteUrl}/#author`,
      },
    },
    {
      "@type": "Person",
      "@id": `${siteUrl}/#author`,
      name: "Sameer Prajapati",
      alternateName: "SamXop123",
      url: "https://samxop123.xyz",
      sameAs: [
        "https://github.com/SamXop123",
        "https://github.com/SamXop123/Trackora",
        "https://samxop123.xyz",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "Trackora Desktop",
      alternateName: "Trackora — Local-First Screen Time Tracker",
      url: siteUrl,
      inLanguage: "en-US",
      description:
        "Official website for Trackora Desktop, the free 100% offline screen time and application activity tracker for Windows 10/11, Fedora GNOME Wayland, and Linux Mint.",
      publisher: {
        "@id": `${siteUrl}/#author`,
      },
      about: {
        "@id": `${siteUrl}/#software`,
      },
    },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${manrope.variable} ${jetbrainsMono.variable} ${geist.variable} ${geistMono.variable} ${inter.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
