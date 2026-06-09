import { z } from "zod";

// Fail-fast environment validation. Imported by instrumentation.ts at boot
// and by anything server-side that needs config. Every var has a default so
// the app runs with zero configuration in local-first mode.
const EnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  // Directory for the embedded PGlite database (relative to project root).
  PGLITE_DIR: z.string().min(1).default(".pglite"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
});

export type Env = z.infer<typeof EnvSchema>;

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  const lines = parsed.error.issues
    .map((i) => `  ${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("\n");
  console.error(`✖ Invalid environment:\n${lines}`);
  throw new Error("Environment validation failed — see issues above");
}

export const env: Env = parsed.data;
