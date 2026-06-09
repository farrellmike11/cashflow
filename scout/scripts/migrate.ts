// Apply drizzle migrations to the embedded PGlite database.
// ⚠️ PGlite is single-writer: stop the dev server before running this.
// Scripts use relative imports — tsx does not resolve the "@/" alias.

import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { env } from "../src/env";

async function main() {
  const dataDir = path.resolve(process.cwd(), env.PGLITE_DIR);
  const client = new PGlite(dataDir);
  const db = drizzle(client);
  await migrate(db, {
    migrationsFolder: path.resolve(process.cwd(), "drizzle"),
  });
  await client.close();
  console.log(`✓ migrations applied → ${dataDir}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
