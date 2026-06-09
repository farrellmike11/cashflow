import { clamp01 } from "../utils";
import {
  type RubricCriterion,
  rubricFor,
  SEGMENT1_ALLOWED,
  SEGMENT1_RUBRIC,
  SEGMENT1_VERSION,
  SEGMENT2_ALLOWED,
  SEGMENT2_RUBRIC,
  SEGMENT2_VERSION,
} from "./rubrics";

export type ScoreResult = {
  total: number; // 0..100, integer
  subscores: Record<string, number>; // points earned per criterion (0..weight)
  version: string;
};

function score(
  rubric: readonly RubricCriterion[],
  allowed: ReadonlySet<string>,
  version: string,
  signals: Record<string, number>
): ScoreResult {
  // EEOC guard: refuse any signal key that is not explicitly allowlisted.
  for (const key of Object.keys(signals)) {
    if (!allowed.has(key)) {
      throw new Error(
        `Signal "${key}" is not on the ${version} scoring allowlist (EEOC guard)`
      );
    }
  }

  const subscores: Record<string, number> = {};
  let total = 0;
  for (const criterion of rubric) {
    const value = clamp01(signals[criterion.key] ?? 0);
    const points = Math.round(value * criterion.weight * 10) / 10;
    subscores[criterion.key] = points;
    total += points;
  }

  return { total: Math.round(total), subscores, version };
}

/** Segment 1 (Licensed). Signals must be normalized 0..1 per allowlisted key. */
export function scoreSegment1(signals: Record<string, number>): ScoreResult {
  return score(SEGMENT1_RUBRIC, SEGMENT1_ALLOWED, SEGMENT1_VERSION, signals);
}

/** Segment 2 (Seller). Signals must be normalized 0..1 per allowlisted key. */
export function scoreSegment2(signals: Record<string, number>): ScoreResult {
  return score(SEGMENT2_RUBRIC, SEGMENT2_ALLOWED, SEGMENT2_VERSION, signals);
}

export function scoreForSegment(
  segment: 1 | 2,
  signals: Record<string, number>
): ScoreResult {
  const { rubric, allowed, version } = rubricFor(segment);
  return score(rubric, allowed, version, signals);
}
