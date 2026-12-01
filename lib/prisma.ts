import { PrismaClient } from "@/app/generated/prisma/client";
import fs from "node:fs";
import path from "node:path";

if (process.env.VERCEL === "1") {
  const engine = "libquery_engine-rhel-openssl-3.0.x.so.node";

  console.log("[Prisma Debug]", {
    serverChunks: fs.existsSync(
      path.join(process.cwd(), ".next/server/chunks", engine),
    ),
    generatedPrisma: fs.existsSync(
      path.join(process.cwd(), "app/generated/prisma", engine),
    ),
  });
}

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
