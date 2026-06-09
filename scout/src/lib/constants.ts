// Pure constants — no server imports, safe to use in client components.

export const STAGES = [
  "sourced",
  "pursuing",
  "contacted",
  "screening",
  "interview",
  "offer",
  "hired",
  "passed",
] as const;

export type Stage = (typeof STAGES)[number];

export const STAGE_LABEL: Record<Stage, string> = {
  sourced: "Sourced",
  pursuing: "Pursuing",
  contacted: "Contacted",
  screening: "Screening",
  interview: "Interview",
  offer: "Offer",
  hired: "Hired",
  passed: "Passed",
};

export const SEGMENTS = {
  1: { key: 1, name: "Licensed", blurb: "Experienced/licensed laterals" },
  2: { key: 2, name: "Seller", blurb: "Proven sellers, not-yet-licensed" },
} as const;

export type Segment = keyof typeof SEGMENTS; // 1 | 2

export const SOURCE_LABEL: Record<string, string> = {
  "fl-dfs": "FL DFS",
  "fl-dbpr": "FL DBPR",
  linkedin: "LinkedIn",
  "linkedin-csv": "LinkedIn CSV",
  seed: "Seed",
};

export type ScoreTier = "green" | "blue" | "amber" | "gray";

// ≥80 green · 70–79 blue · 60–69 amber · <60 gray
export function scoreTier(score: number): ScoreTier {
  if (score >= 80) return "green";
  if (score >= 70) return "blue";
  if (score >= 60) return "amber";
  return "gray";
}

export const DECISIONS = ["pass", "pursue"] as const;
export type Decision = (typeof DECISIONS)[number];

export const INGEST_METHODS = [
  "bulk_download",
  "api",
  "human_export",
  "scrape",
] as const;
export type IngestMethod = (typeof INGEST_METHODS)[number];

export const CANDIDATE_STATUSES = ["ACTIVE", "PASSIVE"] as const;
export type CandidateStatus = (typeof CANDIDATE_STATUSES)[number];

// Retention: candidate rows expire 18 months after ingest unless renewed.
export const RETENTION_MONTHS = 18;
