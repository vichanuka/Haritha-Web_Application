// Updates existing documents to the current data model.
//
//   npm run migrate                                   dry run: shows what would change, changes nothing
//   npm run migrate -- --test-db                      dry run on TEST_MONGO_URI
//   npm run migrate -- --test-db --apply              apply on the test database
//   npm run migrate -- --apply --confirm <database>   apply on MONGO_URI (run "npm run backup" first!)
//
// Safe to run more than once: every step only fills in what is missing.
import "dotenv/config";
import mongoose from "mongoose";
import { runMigrations } from "../src/migrations/index.js";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const useTestDb = args.includes("--test-db");
const confirmAt = args.indexOf("--confirm");
const confirmed = confirmAt >= 0 ? args[confirmAt + 1] : undefined;

const uri = useTestDb ? process.env.TEST_MONGO_URI : process.env.MONGO_URI;
if (!uri) {
  console.error(`${useTestDb ? "TEST_MONGO_URI" : "MONGO_URI"} is not set in .env.`);
  process.exit(1);
}

try {
  // autoIndex off: a dry run must not create anything (indexes are a migration step)
  await mongoose.connect(uri, { autoIndex: false });
  const db = mongoose.connection.db!;
  const name = db.databaseName;

  if (useTestDb && !name.endsWith("_test")) {
    throw new Error(`TEST_MONGO_URI points at "${name}", which does not end in "_test".`);
  }
  if (apply && !name.endsWith("_test") && confirmed !== name) {
    throw new Error(
      `This would change the database "${name}". Back it up first (npm run backup), then run:\n  npm run migrate -- --apply --confirm ${name}`,
    );
  }

  console.log(`Database: ${name}`);
  console.log(
    apply ? "Mode: APPLY (documents will be updated)\n" : "Mode: DRY RUN (nothing is changed)\n",
  );
  await runMigrations(db, apply, (line) => console.log(line));
  console.log(apply ? "\nDone." : "\nDry run only. Add --apply to make these changes.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
