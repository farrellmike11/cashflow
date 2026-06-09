// Idempotent reseed from synthetic fixtures (wipes candidate data first).
// ⚠️ PGlite is single-writer: stop the dev server before running this.
// Scripts use relative imports — tsx does not resolve the "@/" alias.

import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { env } from "../src/env";
import { RETENTION_MONTHS } from "../src/lib/constants";
import * as schema from "../src/lib/db/schema";
import { dedupe, dedupKeysFor } from "../src/lib/dedup";
import { scoreForSegment } from "../src/lib/scoring/score";
import { flDbprAdapter } from "../src/lib/sources/fl-dbpr";
import { flDfsAdapter } from "../src/lib/sources/fl-dfs";
import type { NormalizedCandidate } from "../src/lib/sources/types";
import { addMonths } from "../src/lib/utils";

async function main() {
  const dataDir = path.resolve(process.cwd(), env.PGLITE_DIR);
  const client = new PGlite(dataDir);
  const db = drizzle(client, { schema });
  const now = new Date();

  const readFixture = (file: string) =>
    fs.readFileSync(path.resolve(process.cwd(), "fixtures", file), "utf8");

  const parsed: NormalizedCandidate[] = [
    ...flDfsAdapter.parse(readFixture("fl-dfs.csv"), { fetchedAt: now }),
    ...flDbprAdapter.parse(readFixture("fl-dbpr.csv"), { fetchedAt: now }),
  ];

  const { unique, duplicates } = dedupe(parsed);

  // Wipe candidate data (stage history / tasks / activities cascade).
  await db.delete(schema.candidates);

  let bySegment: Record<number, number> = { 1: 0, 2: 0 };
  for (const c of unique) {
    const result = scoreForSegment(c.segment, c.signals);
    const id = randomUUID();
    await db.insert(schema.candidates).values({
      id,
      fullName: c.fullName,
      normalizedName: c.normalizedName,
      city: c.city ?? null,
      state: c.state ?? null,
      crdNumber: c.crdNumber ?? null,
      nmlsId: c.nmlsId ?? null,
      npn: c.npn ?? null,
      flLicenseNumbers: c.flLicenseNumbers,
      currentEmployer: c.currentEmployer ?? null,
      currentTitle: c.currentTitle ?? null,
      segment: c.segment,
      source: c.source,
      status: c.status,
      sourceUrl: c.sourceUrl ?? null,
      profileUrl: c.profileUrl ?? null,
      ingestMethod: c.ingestMethod,
      operator: "seed",
      fetchedAt: c.fetchedAt ?? now,
      ingestedAt: now,
      retentionUntil: addMonths(now, RETENTION_MONTHS),
      subscores: result.subscores,
      totalScore: result.total,
      scoreVersion: result.version,
      pipelineStage: "sourced",
      stageEnteredAt: now,
      dedupKeys: dedupKeysFor(c),
    });
    await db.insert(schema.candidateStage).values({
      id: randomUUID(),
      candidateId: id,
      stage: "sourced",
      enteredAt: now,
      movedBy: "seed",
    });
    bySegment = { ...bySegment, [c.segment]: (bySegment[c.segment] ?? 0) + 1 };
  }

  // Upsert operational source rows with ingest stats.
  const sourceRows = [
    {
      key: flDfsAdapter.key,
      name: flDfsAdapter.name,
      segment: 1,
      tier: flDfsAdapter.tier,
      method: flDfsAdapter.method,
      count: bySegment[1] ?? 0,
    },
    {
      key: flDbprAdapter.key,
      name: flDbprAdapter.name,
      segment: 2,
      tier: flDbprAdapter.tier,
      method: flDbprAdapter.method,
      count: bySegment[2] ?? 0,
    },
    {
      key: "linkedin",
      name: "LinkedIn Recruiter — assisted capture",
      segment: null,
      tier: "D",
      method: "human_export",
      count: 0,
    },
  ];

  for (const s of sourceRows) {
    await db
      .insert(schema.sources)
      .values({
        id: randomUUID(),
        key: s.key,
        name: s.name,
        segment: s.segment,
        tier: s.tier,
        method: s.method,
        enabled: true,
        lastIngestAt: s.count > 0 ? now : null,
        lastIngestCount: s.count,
        totalIngested: s.count,
      })
      .onConflictDoUpdate({
        target: schema.sources.key,
        set: {
          name: s.name,
          lastIngestAt: s.count > 0 ? now : null,
          lastIngestCount: s.count,
          totalIngested: s.count,
        },
      });
  }

  await client.close();
  console.log(
    `✓ seeded ${unique.length} candidates ` +
      `(seg1 ${bySegment[1]}, seg2 ${bySegment[2]}; ` +
      `${duplicates.length} duplicates skipped)`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
