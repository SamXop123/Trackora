import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Inter, JetBrains_Mono, Manrope } from "next/font/google";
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
    default: "Trackora — See Where Your Day Went",
    template: "%s | Trackora",
  },
  description:
    "Automatic, local-first application activity tracking for Windows and Linux. Turn focused time into a private timeline stored on your computer.",
  keywords: [
    "Trackora",
    "screen time tracker",
    "application usage tracker",
    "private time tracker",
    "local-first productivity tracker",
    "Windows activity tracker",
    "GNOME Wayland time tracker",
    "desktop screen time",
  ],
  authors: [{ name: "SamXop123", url: "https://github.com/SamXop123" }],
  creator: "Trackora",
  publisher: "Trackora",
  applicationName: "Trackora",
  alternates: { canonical: siteUrl },
  openGraph: {
    title: "Trackora — See Where Your Day Went",
    description:
      "Automatic application tracking, private timelines and local productivity analytics for Windows and Linux.",
    url: siteUrl,
    siteName: "Trackora",
    locale: "en_US",
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Trackora Attention Observatory — see where your day went" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Trackora — See Where Your Day Went",
    description: "Private, local-first application activity tracking for your desktop.",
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
      applicationCategory: "ProductivityApplication",
      applicationSubCategory: "Screen Time and Application Activity Tracker",
      operatingSystem: "Windows 10, Windows 11, Linux with GNOME Wayland",
      softwareVersion: "2.4.0",
      description:
        "Trackora automatically records focused application time and presents it as local timelines, reports and usage analytics without uploading activity history to a Trackora cloud.",
      url: siteUrl,
      downloadUrl: [
        `${siteUrl}/TrackoraSetup.exe`,
        "https://github.com/SamXop123/Trackora/releases",
      ],
      image: `${siteUrl}/og-image.png`,
      license: "https://github.com/SamXop123/Trackora/blob/main/LICENSE",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
      },
      featureList: [
        "Automatic active application and window focus tracking",
        "Local SQLite activity storage",
        "Daily and weekly usage analytics",
        "Chronological session timeline",
        "Idle, sleep and lock awareness",
        "Per-application analytics and category controls",
        "Local backup and data export",
        "Windows 10/11 and Linux GNOME Wayland support",
      ],
      author: {
        "@type": "Person",
        name: "SamXop123",
        url: "https://github.com/SamXop123",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "Trackora",
      url: siteUrl,
      inLanguage: "en-US",
      description: "The official website for Trackora desktop activity tracking.",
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
      <body>{children}</body>
    </html>
  );
}
