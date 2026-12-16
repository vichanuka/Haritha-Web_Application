// Saves a copy of the whole database (and uploaded images) to backups/.
//
//   npm run backup                 back up MONGO_URI
//   npm run backup -- --test-db    back up TEST_MONGO_URI
//
// Each collection becomes one file in MongoDB Extended JSON, so ids and dates
// come back exactly as they were. Restore with: npm run restore -- <folder>
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { targetUri, useTestDb } from "./db-target.js";

const { EJSON } = mongoose.mongo.BSON;

const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19); // 2026-12-17-10-30-00

try {
  // autoIndex off: a backup must not change the database
  await mongoose.connect(targetUri(), { autoIndex: false });
  const db = mongoose.connection.db!;
  const folder = path.join("backups", `${db.databaseName}-${stamp}`);
  fs.mkdirSync(folder, { recursive: true });
  console.log(`Backing up "${db.databaseName}"${useTestDb ? " (test database)" : ""} to ${folder}`);

  const counts: Record<string, number> = {};
  for (const { name } of await db.listCollections({ type: "collection" }).toArray()) {
    if (name.startsWith("system.")) continue;
    const docs = await db.collection(name).find().toArray();
    fs.writeFileSync(
      path.join(folder, `${name}.json`),
      EJSON.stringify(docs, undefined, 2, { relaxed: false }),
    );
    counts[name] = docs.length;
    console.log(`  ${name}: ${docs.length}`);
  }

  // Plant images live on disk, not in the database
  let images = 0;
  if (fs.existsSync("uploads")) {
    fs.cpSync("uploads", path.join(folder, "uploads"), { recursive: true });
    images = fs.readdirSync("uploads").filter((f) => f !== ".gitkeep").length;
    console.log(`  uploads/: ${images} files`);
  }

  fs.writeFileSync(
    path.join(folder, "manifest.json"),
    JSON.stringify(
      {
        database: db.databaseName,
        createdAt: new Date().toISOString(),
        collections: counts,
        images,
      },
      null,
      2,
    ),
  );
  console.log("Backup complete.");
} catch (error) {
  console.error("Backup failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
