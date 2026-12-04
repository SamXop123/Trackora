import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Product screenshots contain small text, so the default quality of 75 is too soft.
    // WebP at 95 keeps them crisp without the slower encoding of AVIF.
    formats: ["image/webp"],
    qualities: [75, 95],
  },
};

export default nextConfig;
