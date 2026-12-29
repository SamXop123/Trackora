import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Product screenshots contain small text, so the default quality of 75 is too soft.
    // WebP at 95 keeps them crisp without the slower encoding of AVIF.
    formats: ["image/webp"],
    qualities: [75, 95],
  },
  async redirects() {
    return [
      {
        source: "/TrackoraSetup.exe",
        destination: "https://github.com/SamXop123/Trackora/releases/latest/download/TrackoraSetup.exe",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
