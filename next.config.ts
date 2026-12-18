import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["argon2"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
