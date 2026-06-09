import type {
  CandidateStatus,
  IngestMethod,
  Segment,
} from "../constants";

/** A candidate normalized from any source, ready to dedupe + score + insert. */
export type NormalizedCandidate = {
  fullName: string;
  normalizedName: string;
  city?: string;
  state?: string;
  crdNumber?: string;
  nmlsId?: string;
  npn?: string;
  flLicenseNumbers: string[];
  currentEmployer?: string;
  currentTitle?: string;

  segment: Segment;
  source: string;
  status: CandidateStatus;

  sourceUrl?: string;
  profileUrl?: string;
  ingestMethod: IngestMethod;
  operator?: string;
  fetchedAt?: Date;

  /** Normalized 0..1 values for allowlisted scoring keys only. */
  signals: Record<string, number>;
};

export type SourceTier = "A" | "B" | "C" | "D" | "E";

export type SourceAdapter = {
  key: string;
  name: string;
  segment: Segment;
  tier: SourceTier;
  method: IngestMethod;
  /** Parse a bulk export (CSV text) into normalized candidates. */
  parse: (csv: string, opts?: { fetchedAt?: Date }) => NormalizedCandidate[];
};
