const fs = require("node:fs");
const path = require("node:path");

const engine = "libquery_engine-rhel-openssl-3.0.x.so.node";

const source = path.join(process.cwd(), "app/generated/prisma", engine);

const destination = path.join(process.cwd(), ".next/server/chunks", engine);

if (!fs.existsSync(source)) {
  throw new Error(`Prisma engine not found: ${source}`);
}

fs.mkdirSync(path.dirname(destination), { recursive: true });
fs.copyFileSync(source, destination);

console.log("Prisma Query Engine copied successfully.");
