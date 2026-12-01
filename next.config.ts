import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        hostname: "0obz4lg7a9.ufs.sh",
      },
    ],
  },

  serverExternalPackages: ["@prisma/client", "prisma"],

  outputFileTracingIncludes: {
    "/*": ["./app/generated/prisma/**/*"],
  },
};

export default nextConfig;
