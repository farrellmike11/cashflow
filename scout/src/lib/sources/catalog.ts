// Source catalog + compliance posture. Mirrors the planning doc's source
// tiers; the Sources screen renders this. EXCLUDED entries are listed on
// purpose so the policy is visible in the product, not just in a doc.

export type CatalogEntry = {
  key: string;
  name: string;
  segments: string; // display string, e.g. "1", "2", "1/2"
  tier: "A" | "B" | "C" | "D" | "E" | "—";
  how: string;
  status: "live" | "next" | "later" | "excluded";
  statusNote: string;
};

export const SOURCE_CATALOG: CatalogEntry[] = [
  {
    key: "fl-dfs",
    name: "FL DFS — insurance / financial licensees",
    segments: "1",
    tier: "A",
    how: "Official bulk CSV download",
    status: "live",
    statusNote: "Live on sample fixture; real connector gated on Phase-0 public-records review",
  },
  {
    key: "fl-dbpr",
    name: "FL DBPR — real-estate licensees",
    segments: "2",
    tier: "A",
    how: "Official bulk records download",
    status: "live",
    statusNote: "Live on sample fixture; real connector gated on Phase-0 public-records review",
  },
  {
    key: "sec-iapd",
    name: "SEC IAPD / Form ADV",
    segments: "1",
    tier: "A",
    how: "Official bulk dataset",
    status: "next",
    statusNote: "Planned next Tier-A source",
  },
  {
    key: "finra-verify",
    name: "FINRA BrokerCheck / NMLS / CFP",
    segments: "1/2",
    tier: "B",
    how: "Per-candidate verification only (ToU bars bulk scraping)",
    status: "next",
    statusNote: "Verify-only — never bulk",
  },
  {
    key: "linkedin",
    name: "LinkedIn Recruiter / Sales Navigator",
    segments: "1/2",
    tier: "D",
    how: "Official RSC API → paid-seat assisted capture (throttled) → scrape last resort",
    status: "live",
    statusNote: "Assisted capture live; RSC API is the partner-gated next step",
  },
  {
    key: "opt-in",
    name: "Opt-in job-seeker feeds (open-to-work)",
    segments: "1/2",
    tier: "—",
    how: "Feeds mark candidates ACTIVE",
    status: "later",
    statusNote: "Later phase",
  },
  {
    key: "social",
    name: "General social (FB / IG / TikTok / X) · NIPR PDB",
    segments: "—",
    tier: "E",
    how: "—",
    status: "excluded",
    statusNote: "EXCLUDED — ToS + EEOC signal density / FCRA-gated. Do not add.",
  },
];
