// Puts a backup made by "npm run backup" back into a database.
//
//   npm run restore -- backups/<folder> --test-db                     into TEST_MONGO_URI
//   npm run restore -- backups/<folder> --confirm <database>          into MONGO_URI
//
// Every collection in the backup REPLACES the one in the database. Collections
// that are not in the backup are left alone. Images in the backup are copied
// back to uploads/ when missing (existing files are not overwritten).
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { flagValue, targetUri, useTestDb } from "./db-target.js";

const { EJSON } = mongoose.mongo.BSON;

const folder = process.argv
  .slice(2)
  .find((a) => !a.startsWith("--") && a !== flagValue("--confirm"));
if (!folder || !fs.existsSync(path.join(folder, "manifest.json"))) {
  console.error("Usage: npm run restore -- backups/<folder> (--test-db | --confirm <database>)");
  console.error("The folder must contain the manifest.json written by npm run backup.");
  process.exit(1);
}

try {
  await mongoose.connect(targetUri(), { autoIndex: false });
  const db = mongoose.connection.db!;
  const name = db.databaseName;
  if (useTestDb && !name.endsWith("_test"))
    throw new Error(`TEST_MONGO_URI points at "${name}", which does not end in "_test".`);
  if (!name.endsWith("_test") && flagValue("--confirm") !== name) {
    throw new Error(
      `This would replace data in "${name}". To go ahead, run:\n  npm run restore -- ${folder} --confirm ${name}`,
    );
  }

  const files = fs.readdirSync(folder).filter((f) => f.endsWith(".json") && f !== "manifest.json");
  console.log(`Restoring ${folder} into "${name}"`);
  for (const file of files) {
    const collection = path.basename(file, ".json");
    const docs = EJSON.parse(fs.readFileSync(path.join(folder, file), "utf8"), {
      relaxed: false,
    }) as mongoose.mongo.Document[];
    await db.collection(collection).deleteMany({});
    if (docs.length) await db.collection(collection).insertMany(docs);
    console.log(`  ${collection}: ${docs.length}`);
  }

  const images = path.join(folder, "uploads");
  if (fs.existsSync(images)) {
    fs.mkdirSync("uploads", { recursive: true });
    let copied = 0;
    for (const f of fs.readdirSync(images)) {
      if (!fs.existsSync(path.join("uploads", f))) {
        fs.copyFileSync(path.join(images, f), path.join("uploads", f));
        copied++;
      }
    }
    console.log(`  uploads/: ${copied} missing files copied back`);
  }
  console.log("Restore complete.");
} catch (error) {
  console.error("Restore failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
