import { randomUUID } from "node:crypto";
import { arrayOverlaps, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { err, handleRouteError, limited, ok, parseBody } from "@/lib/api";
import { RETENTION_MONTHS } from "@/lib/constants";
import { db } from "@/lib/db/client";
import { candidates, candidateStage, doNotContact, sources } from "@/lib/db/schema";
import { dedupKeysFor } from "@/lib/dedup";
import { logger } from "@/lib/logger";
import { getCandidateRow } from "@/lib/queries";
import { scoreForSegment } from "@/lib/scoring/score";
import { buildLinkedInCandidate } from "@/lib/sources/linkedin";
import { addMonths } from "@/lib/utils";

// LinkedIn assisted capture: a human reads the profile, the app does the rest.
const Body = z.object({
  profileUrl: z.string().min(1),
  fullName: z.string().min(1).max(200),
  segment: z.union([z.literal(1), z.literal(2)]),
  city: z.string().max(100).optional(),
  state: z.string().max(2).optional(),
  currentEmployer: z.string().max(200).optional(),
  currentTitle: z.string().max(200).optional(),
  operator: z.string().max(100).optional(),

  // Segment 1 facts
  licenseActive: z.boolean().optional(),
  yearsLicensed: z.number().min(0).max(60).optional(),
  designations: z.string().max(200).optional(),
  cleanRecord: z.boolean().optional(),

  // Segment 2 facts
  quotaRole: z.enum(["none", "partial", "full"]).optional(),
  yearsSelling: z.number().min(0).max(60).optional(),
  progression: z.boolean().optional(),
  adjacentLicense: z.boolean().optional(),
  activeSeeker: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const blocked = limited(req, "import", { capacity: 10, refillPerSec: 0.5 });
    if (blocked) return blocked;

    const parsed = await parseBody(req, Body);
    if (!parsed.ok) return parsed.response;

    let normalized;
    try {
      normalized = buildLinkedInCandidate(parsed.data);
    } catch (e) {
      return err(422, e instanceof Error ? e.message : "Invalid capture input");
    }

    const keys = dedupKeysFor(normalized);

    // Do-not-contact takes precedence over everything.
    const dnc = await db
      .select()
      .from(doNotContact)
      .where(inArray(doNotContact.key, keys));
    if (dnc.length > 0) {
      return err(409, "Candidate is on the do-not-contact list");
    }

    const existing = await db
      .select({ id: candidates.id, fullName: candidates.fullName })
      .from(candidates)
      .where(arrayOverlaps(candidates.dedupKeys, keys))
      .limit(1);
    if (existing[0]) {
      return err(409, `Already in pipeline as "${existing[0].fullName}"`, {
        candidateId: existing[0].id,
      });
    }

    const result = scoreForSegment(normalized.segment, normalized.signals);
    const now = new Date();
    const id = randomUUID();

    await db.insert(candidates).values({
      id,
      fullName: normalized.fullName,
      normalizedName: normalized.normalizedName,
      city: normalized.city ?? null,
      state: normalized.state ?? null,
      flLicenseNumbers: normalized.flLicenseNumbers,
      currentEmployer: normalized.currentEmployer ?? null,
      currentTitle: normalized.currentTitle ?? null,
      segment: normalized.segment,
      source: normalized.source,
      status: normalized.status,
      sourceUrl: normalized.sourceUrl ?? null,
      profileUrl: normalized.profileUrl ?? null,
      ingestMethod: normalized.ingestMethod,
      operator: normalized.operator ?? "user",
      fetchedAt: normalized.fetchedAt ?? now,
      ingestedAt: now,
      retentionUntil: addMonths(now, RETENTION_MONTHS),
      subscores: result.subscores,
      totalScore: result.total,
      scoreVersion: result.version,
      pipelineStage: "sourced",
      stageEnteredAt: now,
      dedupKeys: keys,
    });
    await db.insert(candidateStage).values({
      id: randomUUID(),
      candidateId: id,
      stage: "sourced",
      enteredAt: now,
      movedBy: normalized.operator ?? "user",
    });
    await db
      .update(sources)
      .set({
        lastIngestAt: now,
        lastIngestCount: 1,
        totalIngested: sql`${sources.totalIngested} + 1`,
      })
      .where(eq(sources.key, "linkedin"));

    logger.info({ id, segment: normalized.segment, score: result.total }, "linkedin capture imported");

    const row = await getCandidateRow(id);
    return ok(row, 201);
  } catch (e) {
    return handleRouteError("POST /api/candidates/import", e);
  }
}
