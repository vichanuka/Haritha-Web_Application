// Shared by the database scripts: picks MONGO_URI, or TEST_MONGO_URI with --test-db.
import "dotenv/config";

export const useTestDb = process.argv.includes("--test-db");

export const targetUri = (): string => {
  const name = useTestDb ? "TEST_MONGO_URI" : "MONGO_URI";
  const uri = process.env[name];
  if (!uri) {
    console.error(`${name} is not set in .env.`);
    process.exit(1);
  }
  return uri;
};

/** The value after a flag, e.g. flagValue("--confirm") for "--confirm haritha" */
export const flagValue = (flag: string): string | undefined => {
  const at = process.argv.indexOf(flag);
  return at >= 0 ? process.argv[at + 1] : undefined;
};
