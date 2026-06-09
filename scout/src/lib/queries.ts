import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, ilike, isNull, ne, or } from "drizzle-orm";
import type {
  ActivityItem,
  CandidateDetail,
  CandidateRow,
  StageCounts,
  StageHistoryItem,
  TaskItem,
} from "../components/pipeline/types";
import {
  type CandidateStatus,
  type Decision,
  type ScoreTier,
  scoreTier,
  type Segment,
  type Stage,
  STAGES,
} from "./constants";
import { db } from "./db/client";
import {
  activities,
  candidates,
  candidateStage,
  sources,
  tasks,
} from "./db/schema";

type CandidateRecord = typeof candidates.$inferSelect;

const notDeleted = ne(candidates.deletionState, "deleted");

const iso = (d: Date | null): string | null => (d ? d.toISOString() : null);

function toRow(c: CandidateRecord): CandidateRow {
  return {
    id: c.id,
    fullName: c.fullName,
    city: c.city,
    state: c.state,
    currentEmployer: c.currentEmployer,
    currentTitle: c.currentTitle,
    segment: c.segment as Segment,
    source: c.source,
    status: c.status as CandidateStatus,
    totalScore: c.totalScore,
    scoreVersion: c.scoreVersion,
    subscores: c.subscores,
    pipelineStage: c.pipelineStage as Stage,
    decision: (c.decision as Decision | null) ?? null,
    profileUrl: c.profileUrl,
    ingestedAt: c.ingestedAt.toISOString(),
  };
}

export type ListFilters = {
  stage?: Stage;
  segment?: Segment;
  q?: string;
  undecidedOnly?: boolean;
};

export async function listCandidates(
  filters: ListFilters = {}
): Promise<CandidateRow[]> {
  const clauses = [notDeleted];
  if (filters.stage) clauses.push(eq(candidates.pipelineStage, filters.stage));
  if (filters.segment) clauses.push(eq(candidates.segment, filters.segment));
  if (filters.undecidedOnly) clauses.push(isNull(candidates.decision));
  if (filters.q) {
    const pattern = `%${filters.q}%`;
    const match = or(
      ilike(candidates.fullName, pattern),
      ilike(candidates.currentEmployer, pattern),
      ilike(candidates.currentTitle, pattern)
    );
    if (match) clauses.push(match);
  }

  const rows = await db
    .select()
    .from(candidates)
    .where(and(...clauses))
    .orderBy(desc(candidates.totalScore), asc(candidates.fullName))
    .limit(500);

  return rows.map(toRow);
}

export async function getCandidateRow(id: string): Promise<CandidateRow | null> {
  const rows = await db
    .select()
    .from(candidates)
    .where(and(eq(candidates.id, id), notDeleted))
    .limit(1);
  const c = rows[0];
  return c ? toRow(c) : null;
}

/** Move a candidate to a new stage, closing the open history row. */
export async function moveCandidateStage(
  candidateId: string,
  stage: Stage,
  movedBy?: string
): Promise<void> {
  const now = new Date();
  await db
    .update(candidateStage)
    .set({ exitedAt: now })
    .where(
      and(
        eq(candidateStage.candidateId, candidateId),
        isNull(candidateStage.exitedAt)
      )
    );
  await db.insert(candidateStage).values({
    id: randomUUID(),
    candidateId,
    stage,
    enteredAt: now,
    movedBy: movedBy ?? null,
  });
  await db
    .update(candidates)
    .set({ pipelineStage: stage, stageEnteredAt: now })
    .where(eq(candidates.id, candidateId));
}

export async function stageCounts(): Promise<StageCounts> {
  const rows = await db
    .select({ stage: candidates.pipelineStage, n: count() })
    .from(candidates)
    .where(notDeleted)
    .groupBy(candidates.pipelineStage);

  const byStage = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<
    Stage,
    number
  >;
  let total = 0;
  for (const r of rows) {
    const stage = r.stage as Stage;
    if (stage in byStage) byStage[stage] = Number(r.n);
    total += Number(r.n);
  }
  return { total, byStage };
}

export async function getCandidateDetail(
  id: string
): Promise<CandidateDetail | null> {
  const found = await db
    .select()
    .from(candidates)
    .where(and(eq(candidates.id, id), notDeleted))
    .limit(1);
  const c = found[0];
  if (!c) return null;

  const [historyRows, taskRows, activityRows] = await Promise.all([
    db
      .select()
      .from(candidateStage)
      .where(eq(candidateStage.candidateId, id))
      .orderBy(desc(candidateStage.enteredAt)),
    db
      .select()
      .from(tasks)
      .where(eq(tasks.candidateId, id))
      .orderBy(asc(tasks.done), asc(tasks.dueAt), desc(tasks.createdAt)),
    db
      .select()
      .from(activities)
      .where(eq(activities.candidateId, id))
      .orderBy(desc(activities.createdAt)),
  ]);

  const stageHistory: StageHistoryItem[] = historyRows.map((h) => ({
    id: h.id,
    stage: h.stage as Stage,
    enteredAt: h.enteredAt.toISOString(),
    exitedAt: iso(h.exitedAt),
    movedBy: h.movedBy,
  }));

  const taskItems: TaskItem[] = taskRows.map((t) => ({
    id: t.id,
    title: t.title,
    dueAt: iso(t.dueAt),
    done: t.done,
    createdAt: t.createdAt.toISOString(),
    completedAt: iso(t.completedAt),
  }));

  const activityItems: ActivityItem[] = activityRows.map((a) => ({
    id: a.id,
    type: a.type as "note" | "outreach",
    channel: a.channel,
    body: a.body,
    createdAt: a.createdAt.toISOString(),
    createdBy: a.createdBy,
  }));

  return {
    ...toRow(c),
    npn: c.npn,
    crdNumber: c.crdNumber,
    nmlsId: c.nmlsId,
    flLicenseNumbers: c.flLicenseNumbers,
    sourceUrl: c.sourceUrl,
    ingestMethod: c.ingestMethod,
    operator: c.operator,
    fetchedAt: iso(c.fetchedAt),
    retentionUntil: c.retentionUntil.toISOString(),
    legalBasis: c.legalBasis,
    stageEnteredAt: c.stageEnteredAt.toISOString(),
    nextActionDue: iso(c.nextActionDue),
    owner: c.owner,
    stageHistory,
    tasks: taskItems,
    activities: activityItems,
  };
}

export type SourceRow = {
  key: string;
  name: string;
  segment: number | null;
  tier: string;
  method: string;
  enabled: boolean;
  lastIngestAt: string | null;
  lastIngestCount: number;
  totalIngested: number;
};

export async function listSources(): Promise<SourceRow[]> {
  const rows = await db.select().from(sources).orderBy(asc(sources.key));
  return rows.map((s) => ({
    key: s.key,
    name: s.name,
    segment: s.segment,
    tier: s.tier,
    method: s.method,
    enabled: s.enabled,
    lastIngestAt: iso(s.lastIngestAt),
    lastIngestCount: s.lastIngestCount,
    totalIngested: s.totalIngested,
  }));
}

export type ReportingStats = {
  total: number;
  byStage: Record<Stage, number>;
  decisions: { pursue: number; pass: number; undecided: number };
  segments: Array<{
    segment: Segment;
    count: number;
    avgScore: number;
    pursued: number;
    active: number;
  }>;
  tiers: Record<ScoreTier, number>;
  sources: Array<{ source: string; count: number }>;
};

export async function reportingStats(): Promise<ReportingStats> {
  const rows = await db
    .select({
      segment: candidates.segment,
      totalScore: candidates.totalScore,
      decision: candidates.decision,
      stage: candidates.pipelineStage,
      source: candidates.source,
      status: candidates.status,
    })
    .from(candidates)
    .where(notDeleted);

  const byStage = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<
    Stage,
    number
  >;
  const decisions = { pursue: 0, pass: 0, undecided: 0 };
  const tiers: Record<ScoreTier, number> = { green: 0, blue: 0, amber: 0, gray: 0 };
  const segMap = new Map<
    Segment,
    { count: number; scoreSum: number; pursued: number; active: number }
  >();
  const sourceMap = new Map<string, number>();

  for (const r of rows) {
    const stage = r.stage as Stage;
    if (stage in byStage) byStage[stage] += 1;

    if (r.decision === "pursue") decisions.pursue += 1;
    else if (r.decision === "pass") decisions.pass += 1;
    else decisions.undecided += 1;

    tiers[scoreTier(r.totalScore)] += 1;

    const seg = r.segment as Segment;
    const s = segMap.get(seg) ?? { count: 0, scoreSum: 0, pursued: 0, active: 0 };
    s.count += 1;
    s.scoreSum += r.totalScore;
    if (r.decision === "pursue") s.pursued += 1;
    if (r.status === "ACTIVE") s.active += 1;
    segMap.set(seg, s);

    sourceMap.set(r.source, (sourceMap.get(r.source) ?? 0) + 1);
  }

  return {
    total: rows.length,
    byStage,
    decisions,
    segments: [...segMap.entries()]
      .sort(([a], [b]) => a - b)
      .map(([segment, s]) => ({
        segment,
        count: s.count,
        avgScore: s.count ? Math.round(s.scoreSum / s.count) : 0,
        pursued: s.pursued,
        active: s.active,
      })),
    tiers,
    sources: [...sourceMap.entries()]
      .sort(([, a], [, b]) => b - a)
      .map(([source, n]) => ({ source, count: n })),
  };
}
