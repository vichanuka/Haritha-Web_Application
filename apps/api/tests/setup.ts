// Runs before every test file: test-only settings and a throwaway database,
// so tests never touch real data or the real Stripe account.
//
// Database: TEST_MONGO_URI from .env if set (its database name must end in
// "_test", because every collection is wiped between tests). Otherwise an
// in-memory MongoDB is started (the first run downloads it, about 900 MB).
import { beforeAll, afterAll, afterEach } from "vitest";
import fs from "fs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import type { MongoMemoryServer } from "mongodb-memory-server";

const fileEnv = fs.existsSync(".env") ? dotenv.parse(fs.readFileSync(".env")) : {};
const testMongoUri = process.env.TEST_MONGO_URI || fileEnv.TEST_MONGO_URI;

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-validation-123";
process.env.STRIPE_SECRET_KEY = "sk_test_fake";
process.env.LKR_PER_USD = "300";
process.env.FRONTEND_URL = "http://localhost:5173";
process.env.MONGO_URI = "mongodb://placeholder"; // not used by tests

let memoryServer: MongoMemoryServer | undefined;

beforeAll(async () => {
  let uri = testMongoUri;
  if (!uri) {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  // Retry: on slow or flaky networks the Atlas DNS lookup sometimes fails once
  for (let attempt = 1; ; attempt++) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
      break;
    } catch (error) {
      if (attempt >= 4) throw error;
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
  const dbName = mongoose.connection.db!.databaseName;
  if (testMongoUri && !dbName.endsWith("_test")) {
    await mongoose.disconnect();
    throw new Error(`Refusing to run tests on database "${dbName}": its name must end in "_test".`);
  }
  // Start empty, even if something else left data in the test database
  await clearDatabase();
});

const clearDatabase = async () => {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
};

afterEach(clearDatabase);

afterAll(async () => {
  await mongoose.disconnect();
  await memoryServer?.stop();
});
