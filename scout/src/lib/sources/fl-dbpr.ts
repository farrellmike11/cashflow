// FL DBPR (Department of Business & Professional Regulation) — real-estate
// licensees. Segment 2 · Tier A (clean public bulk records).
//
// Currently fed by a synthetic sample fixture. The live connector is gated on
// the Phase-0 public-records review — do not point this at real data first.

import { normalizeName, parseCsv, yearsSince } from "../utils";
import { tenureSignal } from "./signals";
import type { NormalizedCandidate, SourceAdapter } from "./types";

const SOURCE_URL = "https://www.myfloridalicense.com/";

function quotaRoleSignal(licenseType: string, status: string): number {
  const type = licenseType.trim().toLowerCase();
  const base =
    type === "broker" ? 1 : type === "broker associate" ? 0.85 : 0.7;
  const active = status.trim().toLowerCase() === "active";
  return active ? base : base * 0.5;
}

function progressionSignal(
  priorType: string,
  currentType: string,
  years: number
): number {
  const prior = priorType.trim().toLowerCase();
  const current = currentType.trim().toLowerCase();
  if (prior && prior !== current) return 1; // upgraded (e.g. SA → broker)
  if (years >= 5) return 0.4; // sustained in role
  return 0;
}

function activeSeekerSignal(raw: string): number {
  const s = raw.trim().toLowerCase();
  return s === "yes" || s === "true" || s === "1" ? 1 : 0;
}

function parse(csv: string, opts?: { fetchedAt?: Date }): NormalizedCandidate[] {
  const out: NormalizedCandidate[] = [];
  for (const rec of parseCsv(csv)) {
    const fullName = rec["name"] ?? "";
    if (!fullName) continue;
    const licenseNumber = rec["license_number"] ?? "";
    const licenseType = rec["license_type"] ?? "";
    const status = rec["license_status"] ?? "";
    const years = yearsSince(rec["original_license_date"] ?? "");
    const seeker = activeSeekerSignal(rec["active_seeker"] ?? "");

    out.push({
      fullName,
      normalizedName: normalizeName(fullName),
      city: rec["city"] || undefined,
      state: rec["state"] || undefined,
      flLicenseNumbers: licenseNumber ? [licenseNumber] : [],
      currentEmployer: rec["brokerage"] || undefined,
      currentTitle: licenseType || undefined,
      segment: 2,
      source: flDbprAdapter.key,
      status: seeker === 1 ? "ACTIVE" : "PASSIVE",
      sourceUrl: SOURCE_URL,
      profileUrl: licenseNumber
        ? `https://www.myfloridalicense.com/LicenseDetail.asp?id=${encodeURIComponent(licenseNumber)}`
        : undefined,
      ingestMethod: "bulk_download",
      fetchedAt: opts?.fetchedAt,
      signals: {
        quota_role: quotaRoleSignal(licenseType, status),
        tenure: tenureSignal(years, 8),
        progression: progressionSignal(
          rec["prior_license_type"] ?? "",
          licenseType,
          years
        ),
        adjacent_license: status.trim().toLowerCase() === "active" ? 1 : 0.4,
        active_seeker: seeker,
      },
    });
  }
  return out;
}

export const flDbprAdapter: SourceAdapter = {
  key: "fl-dbpr",
  name: "FL DBPR — real-estate licensees",
  segment: 2,
  tier: "A",
  method: "bulk_download",
  parse,
};
