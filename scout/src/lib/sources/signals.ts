// Shared signal normalizers used by source adapters. Every function returns
// a 0..1 value for an allowlisted scoring key — adapters never invent keys.

import { clamp01, normalizeName } from "../utils";

// FL pilot target metros (normalized city names).
const TARGET_METROS = new Set([
  "tampa",
  "st petersburg",
  "saint petersburg",
  "clearwater",
  "brandon",
  "wesley chapel",
  "lakeland",
  "orlando",
  "winter park",
  "miami",
  "coral gables",
  "fort lauderdale",
  "boca raton",
  "west palm beach",
  "jacksonville",
  "sarasota",
  "naples",
  "fort myers",
]);

/** 1 in a target FL metro · 0.5 elsewhere in FL · 0.15 out of state. */
export function geographySignal(city?: string, state?: string): number {
  const st = (state ?? "").trim().toUpperCase();
  const c = normalizeName(city ?? "");
  if (st === "FL" && TARGET_METROS.has(c)) return 1;
  if (st === "FL") return 0.5;
  return 0.15;
}

const PREMIUM_DESIGNATIONS = new Set(["CFP", "CLU", "CHFC", "RICP", "CFA", "CPA"]);

/** Semicolon/comma list of credentials → 0..1 (premium 0.6 each, other 0.25). */
export function designationsSignal(raw?: string): number {
  if (!raw) return 0;
  const tokens = raw
    .split(/[;,]/)
    .map((t) => t.trim().toUpperCase().replace(/[^A-Z]/g, ""))
    .filter(Boolean);
  let score = 0;
  for (const t of tokens) {
    score += PREMIUM_DESIGNATIONS.has(t) ? 0.6 : 0.25;
  }
  return clamp01(score);
}

/** Years in role/license → 0..1, linear up to a cap. */
export function tenureSignal(years: number, capYears: number): number {
  return clamp01(years / capYears);
}
