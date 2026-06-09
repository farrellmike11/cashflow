// FL DFS (Department of Financial Services) — insurance / financial-services
// licensees. Segment 1 · Tier A (clean public bulk download).
//
// Currently fed by a synthetic sample fixture. The live connector is gated on
// the Phase-0 public-records review — do not point this at real data first.

import { normalizeName, parseCsv, yearsSince } from "../utils";
import {
  designationsSignal,
  geographySignal,
  tenureSignal,
} from "./signals";
import type { NormalizedCandidate, SourceAdapter } from "./types";

const SOURCE_URL = "https://licenseesearch.fldfs.com/";

function licenseStatusSignal(status: string): number {
  const s = status.trim().toLowerCase();
  if (s === "active") return 1;
  if (s === "probation") return 0.3;
  return 0;
}

function cleanRecordSignal(actions: string): number {
  const n = Number.parseInt(actions || "0", 10);
  if (Number.isNaN(n) || n <= 0) return 1;
  return n === 1 ? 0.3 : 0;
}

function parse(csv: string, opts?: { fetchedAt?: Date }): NormalizedCandidate[] {
  const out: NormalizedCandidate[] = [];
  for (const rec of parseCsv(csv)) {
    const fullName = rec["name"] ?? "";
    if (!fullName) continue;
    const licenseNumber = rec["license_number"] ?? "";
    const years = yearsSince(rec["original_issue_date"] ?? "");

    out.push({
      fullName,
      normalizedName: normalizeName(fullName),
      city: rec["city"] || undefined,
      state: rec["state"] || undefined,
      npn: rec["npn"] || undefined,
      flLicenseNumbers: licenseNumber ? [licenseNumber] : [],
      currentEmployer: rec["current_employer"] || undefined,
      currentTitle: rec["current_title"] || undefined,
      segment: 1,
      source: flDfsAdapter.key,
      status: "PASSIVE",
      sourceUrl: SOURCE_URL,
      profileUrl: licenseNumber
        ? `https://licenseesearch.fldfs.com/Licensee/${encodeURIComponent(licenseNumber)}`
        : undefined,
      ingestMethod: "bulk_download",
      fetchedAt: opts?.fetchedAt,
      signals: {
        license_status: licenseStatusSignal(rec["license_status"] ?? ""),
        tenure: tenureSignal(years, 10),
        designations: designationsSignal(rec["designations"]),
        geography: geographySignal(rec["city"], rec["state"]),
        clean_record: cleanRecordSignal(rec["disciplinary_actions"] ?? "0"),
      },
    });
  }
  return out;
}

export const flDfsAdapter: SourceAdapter = {
  key: "fl-dfs",
  name: "FL DFS — insurance/financial licensees",
  segment: 1,
  tier: "A",
  method: "bulk_download",
  parse,
};
