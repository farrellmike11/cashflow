// Scoring rubrics — transparent, versioned, EEOC-safe.
//
// 🔒 Hard rule: scoring accepts ONLY normalized 0..1 signal values for the
// allowlisted keys below. Protected characteristics and their proxies
// (age/grad-year, name-ethnicity, photos, ZIP code, employment gaps,
// "culture fit", alma mater) have no key here, so they CANNOT score.
// The same constraint applies to AI outreach drafting.
// Do not widen an allowlist without an EEOC review.

export type RubricCriterion = {
  key: string;
  label: string;
  weight: number; // points out of 100
  description: string;
};

// ── Segment 1: Licensed (experienced/licensed laterals) ────────────────────
export const SEGMENT1_VERSION = "s1-v1";

export const SEGMENT1_RUBRIC: readonly RubricCriterion[] = [
  {
    key: "license_status",
    label: "License status",
    weight: 25,
    description: "Active, in-good-standing license (life/health/variable)",
  },
  {
    key: "tenure",
    label: "Tenure",
    weight: 20,
    description: "Years licensed, capped at 10",
  },
  {
    key: "designations",
    label: "Designations",
    weight: 20,
    description: "CFP / CLU / ChFC / RICP and similar credentials",
  },
  {
    key: "geography",
    label: "Geography",
    weight: 15,
    description: "Presence in a target Florida metro",
  },
  {
    key: "clean_record",
    label: "Clean record",
    weight: 20,
    description: "No disciplinary or regulatory actions on file",
  },
] as const;

export const SEGMENT1_ALLOWED: ReadonlySet<string> = new Set(
  SEGMENT1_RUBRIC.map((c) => c.key)
);

// ── Segment 2: Seller (proven sellers, not-yet-licensed) ───────────────────
export const SEGMENT2_VERSION = "s2-v1";

export const SEGMENT2_RUBRIC: readonly RubricCriterion[] = [
  {
    key: "quota_role",
    label: "Quota role",
    weight: 30,
    description: "Currently in a commission/quota-carrying sales role",
  },
  {
    key: "tenure",
    label: "Tenure",
    weight: 20,
    description: "Years in the selling role, capped at 8",
  },
  {
    key: "progression",
    label: "Progression",
    weight: 20,
    description: "Upward movement (e.g. sales associate → broker)",
  },
  {
    key: "adjacent_license",
    label: "Adjacent license",
    weight: 20,
    description: "Holds an adjacent professional license (e.g. real estate)",
  },
  {
    key: "active_seeker",
    label: "Active seeker",
    weight: 10,
    description: "Signals of actively exploring a move",
  },
] as const;

export const SEGMENT2_ALLOWED: ReadonlySet<string> = new Set(
  SEGMENT2_RUBRIC.map((c) => c.key)
);

export function rubricFor(segment: 1 | 2): {
  rubric: readonly RubricCriterion[];
  allowed: ReadonlySet<string>;
  version: string;
} {
  return segment === 1
    ? { rubric: SEGMENT1_RUBRIC, allowed: SEGMENT1_ALLOWED, version: SEGMENT1_VERSION }
    : { rubric: SEGMENT2_RUBRIC, allowed: SEGMENT2_ALLOWED, version: SEGMENT2_VERSION };
}
