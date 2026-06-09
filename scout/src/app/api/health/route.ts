import { count } from "drizzle-orm";
import { err, ok } from "@/lib/api";
import { db } from "@/lib/db/client";
import { candidates } from "@/lib/db/schema";

export async function GET() {
  try {
    const rows = await db.select({ n: count() }).from(candidates);
    return ok({
      status: "ok",
      db: "up",
      candidates: Number(rows[0]?.n ?? 0),
    });
  } catch {
    return err(503, "Database unavailable");
  }
}
