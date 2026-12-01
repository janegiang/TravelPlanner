import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

export const runtime = "nodejs";

export async function GET() {
  const engine = "libquery_engine-rhel-openssl-3.0.x.so.node";

  const locations = [
    path.join(process.cwd(), ".next/server/chunks", engine),
    path.join(process.cwd(), "app/generated/prisma", engine),
  ];

  return NextResponse.json({
    results: locations.map((location, index) => ({
      location: index === 0 ? "server-chunks" : "generated-prisma",
      exists: fs.existsSync(location),
    })),
  });
}
