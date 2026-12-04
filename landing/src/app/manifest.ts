import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Trackora",
    short_name: "Trackora",
    description: "Local-first application activity tracking for Windows and Linux.",
    start_url: "/",
    display: "standalone",
    background_color: "#03060b",
    theme_color: "#03060b",
    icons: [
      { src: "/icon.png", sizes: "256x256", type: "image/png" },
      { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
