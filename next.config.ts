import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        hostname: "0obz4lg7a9.ufs.sh",
      },
    ],
  },

  // Include Prisma Query Engine in Vercel deployment
  outputFileTracingIncludes: {
    "/*": ["./app/generated/prisma/libquery_engine-rhel-openssl-3.0.x.so.node"],
  },
};

export default nextConfig;
