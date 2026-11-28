import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        hostname: "0obz4lg7a9.ufs.sh",
      },
    ],
  },

  serverExternalPackages: ["@prisma/client", ".prisma/client"],

  outputFileTracingIncludes: {
    "/*": ["./app/generated/prisma/libquery_engine-rhel-openssl-3.0.x.so.node"],
  },
};

export default nextConfig;
