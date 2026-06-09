import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { env } from "../../env";
import * as schema from "./schema";

// PGlite is an embedded single-writer Postgres. Two rules keep it happy:
//  1. Init lazily (Proxy) so Next's multi-worker build doesn't open the data
//     dir N times and collide.
//  2. Cache on globalThis so dev HMR reuses one connection.
// To graduate to a hosted team DB, replace this file with a node-postgres
// client at DATABASE_URL — schema and queries are unchanged.

export type Db = PgliteDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __scoutDb?: Db };

function createDb(): Db {
  const dataDir = path.resolve(process.cwd(), env.PGLITE_DIR);
  const client = new PGlite(dataDir);
  return drizzle(client, { schema });
}

export const db: Db = new Proxy({} as Db, {
  get(_target, prop) {
    const instance = (globalForDb.__scoutDb ??= createDb());
    const value = Reflect.get(instance, prop) as unknown;
    return typeof value === "function"
      ? (value as (...args: unknown[]) => unknown).bind(instance)
      : value;
  },
});
