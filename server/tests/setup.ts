// Imported FIRST by every test file: it prepares the environment before the app loads.
// Tests use their own database and wipe it, so we refuse to run against anything else.

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error("TEST_DATABASE_URL is not set. Add it to server/.env (see .env.example).");
}
const databaseName = new URL(testDatabaseUrl).pathname.slice(1);
if (!databaseName.endsWith("_test")) {
  throw new Error(`Refusing to run tests: database "${databaseName}" must end with "_test".`);
}

export const TEST_JWT_SECRET = "test-only-secret-0123456789abcdef0123456789abcdef";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = testDatabaseUrl;
process.env.JWT_SECRET = TEST_JWT_SECRET;
process.env.CLIENT_ORIGIN = "http://localhost:3000";
process.env.BCRYPT_ROUNDS = "4"; // fast hashing for tests only
process.env.RATE_LIMIT_GLOBAL_MAX = "100000";
if (process.env.RATE_LIMIT_TEST_MODE !== "true") {
  process.env.RATE_LIMIT_AUTH_MAX = "100000";
}

