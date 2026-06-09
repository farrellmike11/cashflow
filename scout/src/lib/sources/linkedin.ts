// LinkedIn assisted capture — a human with a Recruiter seat reads a profile
// and types the facts in; the app normalizes, scores, and stores it with the
// real profile URL for click-through. ToS-safe because a person, not a bot,
// does the reading. (Official RSC API is the partner-gated next step.)

import type { CandidateStatus, Segment } from "../constants";
import { normalizeLinkedInUrl } from "../dedup";
import { clamp01, normalizeName } from "../utils";
import {
  designationsSignal,
  geographySignal,
  tenureSignal,
} from "./signals";
import type { NormalizedCandidate } from "./types";

export type LinkedInCaptureInput = {
  profileUrl: string;
  fullName: string;
  segment: Segment;
  city?: string;
  state?: string;
  currentEmployer?: string;
  currentTitle?: string;
  status?: CandidateStatus;
  operator?: string;

  // Segment 1 facts (licensed lateral)
  licenseActive?: boolean;
  yearsLicensed?: number;
  designations?: string;
  cleanRecord?: boolean;

  // Segment 2 facts (proven seller)
  quotaRole?: "none" | "partial" | "full";
  yearsSelling?: number;
  progression?: boolean;
  adjacentLicense?: boolean;
  activeSeeker?: boolean;
};

const QUOTA_ROLE_VALUE = { none: 0, partial: 0.5, full: 1 } as const;

export function buildLinkedInCandidate(
  input: LinkedInCaptureInput,
  now: Date = new Date()
): NormalizedCandidate {
  const profileUrl = normalizeLinkedInUrl(input.profileUrl);
  if (!profileUrl.includes("linkedin.com")) {
    throw new Error("profileUrl must be a linkedin.com URL");
  }

  const signals: Record<string, number> =
    input.segment === 1
      ? {
          license_status: input.licenseActive ? 1 : 0,
          tenure: tenureSignal(input.yearsLicensed ?? 0, 10),
          designations: designationsSignal(input.designations),
          geography: geographySignal(input.city, input.state),
          clean_record: input.cleanRecord === false ? 0 : 1,
        }
      : {
          quota_role: QUOTA_ROLE_VALUE[input.quotaRole ?? "none"],
          tenure: tenureSignal(input.yearsSelling ?? 0, 8),
          progression: input.progression ? 1 : 0,
          adjacent_license: input.adjacentLicense ? 1 : 0,
          active_seeker: input.activeSeeker ? 1 : 0,
        };

  for (const [k, v] of Object.entries(signals)) signals[k] = clamp01(v);

  return {
    fullName: input.fullName.trim(),
    normalizedName: normalizeName(input.fullName),
    city: input.city?.trim() || undefined,
    state: input.state?.trim() || undefined,
    flLicenseNumbers: [],
    currentEmployer: input.currentEmployer?.trim() || undefined,
    currentTitle: input.currentTitle?.trim() || undefined,
    segment: input.segment,
    source: "linkedin",
    status: input.status ?? (input.activeSeeker ? "ACTIVE" : "PASSIVE"),
    sourceUrl: profileUrl,
    profileUrl,
    ingestMethod: "human_export",
    operator: input.operator,
    fetchedAt: now,
    signals,
  };
}
