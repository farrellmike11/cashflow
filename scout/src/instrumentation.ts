// Next.js instrumentation hook — runs once per server boot.
// Validates the environment before anything else touches it (fail-fast).
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { env } = await import("./env");
    const { logger } = await import("./lib/logger");
    logger.info(
      { nodeEnv: env.NODE_ENV, pgliteDir: env.PGLITE_DIR },
      "scout: environment validated, booting"
    );
  }
}
