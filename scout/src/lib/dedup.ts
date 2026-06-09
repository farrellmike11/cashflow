// Dedup strategy: strong identifiers first (NPN, CRD, NMLS, FL license,
// LinkedIn profile), name+geo fallback ONLY when no strong id exists — two
// "John Smith"s in Tampa with different NPNs must never merge.

import type { NormalizedCandidate } from "./sources/types";

/** Canonical form of a LinkedIn profile URL (host+path, no query/trailing /). */
export function normalizeLinkedInUrl(url: string): string {
  try {
    const u = new URL(url.startsWith("http") ? url : `https://${url}`);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const path = u.pathname.replace(/\/+$/, "").toLowerCase();
    return `https://${host}${path}`;
  } catch {
    return url.trim().toLowerCase();
  }
}

type DedupFields = Pick<
  NormalizedCandidate,
  | "normalizedName"
  | "city"
  | "state"
  | "crdNumber"
  | "nmlsId"
  | "npn"
  | "flLicenseNumbers"
  | "profileUrl"
>;

export function dedupKeysFor(c: DedupFields): string[] {
  const keys: string[] = [];
  if (c.npn) keys.push(`npn:${c.npn.trim()}`);
  if (c.crdNumber) keys.push(`crd:${c.crdNumber.trim()}`);
  if (c.nmlsId) keys.push(`nmls:${c.nmlsId.trim()}`);
  for (const license of c.flLicenseNumbers) {
    if (license) keys.push(`fl:${license.trim()}`);
  }
  if (c.profileUrl && c.profileUrl.toLowerCase().includes("linkedin.com")) {
    keys.push(`li:${normalizeLinkedInUrl(c.profileUrl)}`);
  }
  if (keys.length === 0) {
    const geo = `${(c.city ?? "").trim().toLowerCase()}|${(c.state ?? "")
      .trim()
      .toLowerCase()}`;
    keys.push(`ng:${c.normalizedName}|${geo}`);
  }
  return keys;
}

export type DedupeResult<T> = {
  unique: T[];
  duplicates: Array<{ candidate: T; matchedKey: string }>;
};

/** Batch dedupe: first occurrence of any key wins; later matches are dupes. */
export function dedupe<T extends DedupFields>(list: T[]): DedupeResult<T> {
  const seen = new Map<string, T>();
  const unique: T[] = [];
  const duplicates: Array<{ candidate: T; matchedKey: string }> = [];

  for (const candidate of list) {
    const keys = dedupKeysFor(candidate);
    const matchedKey = keys.find((k) => seen.has(k));
    if (matchedKey !== undefined) {
      duplicates.push({ candidate, matchedKey });
      continue;
    }
    unique.push(candidate);
    for (const k of keys) seen.set(k, candidate);
  }

  return { unique, duplicates };
}
