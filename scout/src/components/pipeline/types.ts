// Plain DTO types shared between server queries and client components.
// All dates are ISO strings so rows serialize cleanly across the RSC boundary.

import type {
  CandidateStatus,
  Decision,
  Segment,
  Stage,
} from "@/lib/constants";

export type CandidateRow = {
  id: string;
  fullName: string;
  city: string | null;
  state: string | null;
  currentEmployer: string | null;
  currentTitle: string | null;
  segment: Segment;
  source: string;
  status: CandidateStatus;
  totalScore: number;
  scoreVersion: string;
  subscores: Record<string, number>;
  pipelineStage: Stage;
  decision: Decision | null;
  profileUrl: string | null;
  ingestedAt: string;
};

export type StageHistoryItem = {
  id: string;
  stage: Stage;
  enteredAt: string;
  exitedAt: string | null;
  movedBy: string | null;
};

export type TaskItem = {
  id: string;
  title: string;
  dueAt: string | null;
  done: boolean;
  createdAt: string;
  completedAt: string | null;
};

export type ActivityItem = {
  id: string;
  type: "note" | "outreach";
  channel: string | null;
  body: string;
  createdAt: string;
  createdBy: string | null;
};

export type CandidateDetail = CandidateRow & {
  npn: string | null;
  crdNumber: string | null;
  nmlsId: string | null;
  flLicenseNumbers: string[];
  sourceUrl: string | null;
  ingestMethod: string;
  operator: string | null;
  fetchedAt: string | null;
  retentionUntil: string;
  legalBasis: string;
  stageEnteredAt: string;
  nextActionDue: string | null;
  owner: string | null;
  stageHistory: StageHistoryItem[];
  tasks: TaskItem[];
  activities: ActivityItem[];
};

export type StageCounts = {
  total: number;
  byStage: Record<Stage, number>;
};

/** Standard API envelope from lib/api.ts. */
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { message: string; details?: unknown } };
