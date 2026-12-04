import { z } from "zod";

// Every environment variable the app reads is declared here, with validation.
// If something is missing or unsafe the server refuses to start (fail fast).

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),

  DATABASE_URL: z
    .string()
    .regex(/^postgres(ql)?:\/\//, "must start with postgres:// or postgresql://"),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),

  JWT_SECRET: z
    .string()
    .min(32, "must be at least 32 characters")
    .refine((v) => !v.startsWith("replace-with"), "still has the placeholder value from .env.example"),

  CLIENT_ORIGIN: z
    .string()
    .default("http://localhost:3000")
    .pipe(z.url())
    .transform((value) => new URL(value).origin), // strips any trailing slash or path

  TRUST_PROXY: z.coerce.number().int().min(0).default(1),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),

  RATE_LIMIT_GLOBAL_MAX: z.coerce.number().int().min(1).default(120),
  RATE_LIMIT_AUTH_MAX: z.coerce.number().int().min(1).default(10),
});

function loadEnv() {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    // Print variable names and problems only, never the values (they may be secrets).
    const problems = result.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    console.error(`Invalid environment configuration:\n${problems}\nSee server/.env.example.`);
    process.exit(1);
  }
  if (result.data.NODE_ENV === "production" && result.data.BCRYPT_ROUNDS < 10) {
    console.error("Invalid environment configuration:\n  - BCRYPT_ROUNDS: must be at least 10 in production");
    process.exit(1);
  }
  return result.data;
}

export const env = loadEnv();
export const isProduction = env.NODE_ENV === "production";
