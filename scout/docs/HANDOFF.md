> **Note (2026-06-09):** Scout was rebuilt from this handoff in `farrellmike11/cashflow` under `scout/`,
> because the original repo lived only on a local machine. This file is kept as the founding context;
> see `scout/README.md` for current run instructions. Paths below refer to the original local setup.

# Scout — Session Handoff

**Working name:** Scout · **Repo:** `/Users/mike/Desktop/First Agent/scout` (private)
**Owner:** Mike Farrell (Corp Dev) · **Last updated:** 2026-06-09

> Paste this file (or open the repo) in a new session to continue. Read it top to
> bottom first, then `git log` and the planning docs linked below.

---

## 1. What Scout is + why

An internal, local-first **recruiting app** that **finds, scores, and tracks** candidates
for insurance-sales / financial-planning advisor roles (the Northwestern-Mutual archetype).

**It replaces** an inbound "ready-to-hire candidates submit AI-screened videos" service whose
**candidate quality is poor**. Scout's thesis is the inverse: **targeted *outbound*** from
high-signal public licensing data, **fit-scored** against the NWM profile, then **engaged via
LinkedIn Recruiter** → higher conversion. The score *is* the conversion lever.

Two halves on one candidate DB:
1. **Discovery engine** — multi-source ingest → normalize → dedupe → score (per-segment rubric).
2. **Pipeline CRM (ATS-lite)** — stages, candidate detail, notes/tasks, outreach compose+log, reporting.

Two candidate **segments**, scored with **separate rubrics** (never shared):
- **Segment 1 — Licensed:** experienced/licensed laterals (from regulatory directories).
- **Segment 2 — Seller:** proven sellers, not-yet-licensed (e.g. realtors → develop-and-license).

---

## 2. Status — what's built (Phase 1 MVP + early Phase 2)

✅ Local-first stack: Next 16 (App Router) · React 19 · TS **strict** · Tailwind v4 · Drizzle +
   **PGlite** (embedded Postgres, no Docker) · zod · pino · motion · IBM Plex (self-hosted).
✅ Schema + migrations (`drizzle/`), seed from synthetic fixtures (**40 candidates**: 24 FL DFS + 16 FL DBPR).
✅ Scoring engine — Segment-1 & Segment-2 rubrics, transparent + versioned, **EEOC feature-allowlist**.
✅ Sources: **FL DFS** (Seg 1) + **FL DBPR** (Seg 2) bulk adapters; **LinkedIn assisted-capture** (Seg 1/2).
✅ Pipeline UI: clean light table, stage tabs, inline **Pass/Pursue** (optimistic + undo toast),
   sliding **detail panel** (score breakdown, provenance, Notes/Tasks/Outreach tabs).
✅ **Focus Triage** mode (`/pipeline/review`) — keyboard ← Pass / → Pursue.
✅ **Name → source-profile click-through** (`profileUrl`); LinkedIn capture sets it to the real LinkedIn URL.
✅ Reporting (live funnel counts) + Sources screen. Health check, rate limiting, structured logging, env validation.
✅ Tests 8/8 · `tsc` clean · ESLint clean · console clean. 4 commits on `main`.

**Not yet (next options):** Recruiter CSV bulk import · LinkedIn InMail/outreach sequence tracking ·
Reporting polish (conversion %, time-in-stage) · **RSC API** integration (partner-gated) ·
**live FL DFS connector** (real data — Phase-0 compliance-gated).

---

## 3. Run it

```bash
cd "/Users/mike/Desktop/First Agent/scout"
pnpm install                       # if needed

# DB setup (only when schema changed: regenerate first)
./node_modules/.bin/drizzle-kit generate
./node_modules/.bin/tsx scripts/migrate.ts
./node_modules/.bin/tsx scripts/seed.ts        # idempotent reseed (40 candidates)

pnpm dev                           # http://localhost:3200  (redirects / -> /pipeline)

# checks (definition of done)
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/eslint .
node --import tsx --test tests/*.test.ts
```

### ⚠️ Environment gotchas (learned the hard way)
- **`pnpm exec` / `pnpm run` error** in this corepack setup (a deps-status check throws).
  **Call binaries directly** via `./node_modules/.bin/<tool>` instead. `pnpm add` works fine.
- **PGlite is single-writer.** **Stop the dev server before** running `migrate`/`seed`
  (they open the same `./.pglite` dir). Restart dev after.
- **Docker is NOT installed** → we use PGlite (embedded Postgres). To graduate to a hosted
  team DB, swap `src/lib/db/client.ts` for node-postgres at `DATABASE_URL` — schema/queries unchanged.
- **`tsx` scripts don't resolve the `@/` alias** → files under `src/lib/**` and `scripts/**`
  use **relative imports**; app/components use `@/`.
- `src/lib/db/client.ts` inits PGlite **lazily** (Proxy) so Next's multi-worker build doesn't
  open the DB many times and collide.

---

## 4. File map

```
src/
  env.ts                     zod env (fail-fast); instrumentation.ts validates at boot
  lib/
    constants.ts             STAGES, Stage, SEGMENTS, SOURCE_LABEL  (pure — safe in client)
    db/schema.ts             Drizzle pg schema (candidates, candidate_stage, tasks,
                             activities, do_not_contact, sources) + indexes
    db/client.ts             PGlite + Drizzle (lazy Proxy, global-cached)
    scoring/rubrics.ts       SEGMENT1/2_RUBRIC + *_ALLOWED (EEOC allowlist)
    scoring/score.ts         scoreSegment1 / scoreSegment2  (pure, 0..100, versioned)
    sources/types.ts         NormalizedCandidate, SourceAdapter
    sources/fl-dfs.ts        FL DFS adapter  (Seg 1, Tier A, bulk CSV)
    sources/fl-dbpr.ts       FL DBPR adapter (Seg 2, Tier A, bulk CSV)
    sources/linkedin.ts      buildLinkedInCandidate() — assisted capture (Seg 1/2)
    dedup.ts                 dedupKeysFor / dedupe (strong-id first, name+geo fallback)
    queries.ts               listCandidates, stageCounts, getCandidateDetail
    api.ts                   ok/err/parseBody(zod)/limit(rate)  helpers
    logger.ts ratelimit.ts utils.ts
  app/
    layout.tsx globals.css   fonts + design tokens (canvas/ink/primary/pursue/score scale)
    (app)/layout.tsx         sidebar shell
    (app)/pipeline/page.tsx        + review/page.tsx (triage)
    (app)/discovery|reporting|sources/page.tsx
    api/health, candidates (GET list),
        candidates/[id] (GET detail), [id]/decision, [id]/stage,
        [id]/activities (note|outreach), [id]/tasks, [id]/outreach/draft,
        candidates/import (LinkedIn assisted capture)
  components/
    sidebar, icons, page-header, add-linkedin-form
    pipeline/{types, bits, pipeline-view, detail-panel, triage-view}
scripts/{migrate,seed}.ts · fixtures/*.csv · drizzle/ (migrations) · tests/*.test.ts
```

---

## 5. Data model (candidates table, key fields)

Identity: `fullName, normalizedName, city, state, crdNumber, nmlsId, npn, flLicenseNumbers[], currentEmployer, currentTitle`
Classification: `segment(1|2), source, status(ACTIVE|PASSIVE)`
Provenance: `sourceUrl, profileUrl, ingestMethod(bulk_download|api|human_export|scrape), operator, fetchedAt`
Retention: `ingestedAt, retentionUntil(+18mo), legalBasis, deletionState`
Scoring: `subscores(jsonb), totalScore(0..100), scoreVersion`
Pipeline: `decision(pass|pursue), pipelineStage, stageEnteredAt, nextActionDue, owner`
Related tables: `candidate_stage` (history), `tasks`, `activities` (notes+outreach), `do_not_contact`, `sources`.

`STAGES = sourced → pursuing → contacted → screening → interview → offer → hired → passed`

---

## 6. Scoring rubrics (transparent, versioned, EEOC-safe)

**Segment 1 (s1-v1):** License status 25 · Tenure 20 · Designations 20 · Geography 15 · Clean record 20
**Segment 2 (s2-v1):** Quota role 30 · Tenure 20 · Progression 20 · Adjacent license 20 · Active seeker 10

Score color tiers: ≥80 green · 70–79 blue · 60–69 amber · <60 gray.

🔒 **Hard rule:** scoring functions accept ONLY normalized 0..1 signal values for allowlisted
keys. **No protected characteristics or proxies** (age/grad-year, name-ethnicity, photos, ZIP,
employment gaps, "culture fit", alma-mater) — they have no key, so they cannot score. This
applies to AI outreach drafting too. Do not widen the allowlist without an EEOC review.

---

## 7. Sources + compliance posture (do not violate)

| Source | Segment | Tier | How | Status |
|---|---|---|---|---|
| FL DFS (insurance/financial licensees) | 1 | A clean public bulk | official bulk CSV | **live (sample fixture)** |
| FL DBPR (real-estate licensees) | 2 | A clean public bulk | official bulk records | **live (sample fixture)** |
| SEC IAPD / Form ADV | 1 | A | official bulk dataset | next |
| FINRA BrokerCheck / NMLS / CFP | 1/2 | B | per-candidate **verify only** (ToU bars bulk scrape) | next |
| LinkedIn Recruiter / Sales Navigator | 1/2 | D | **official RSC API → paid-seat assisted capture (throttled) → scrape last resort** | **assisted capture live; RSC scaffolded** |
| Opt-in job-seeker sources (open-to-work) | 1/2 | — | feeds → marks candidates `ACTIVE` | later |
| General social (FB/IG/TikTok/X) · NIPR PDB | — | E / C | **EXCLUDED** (ToS + EEOC density / FCRA-gated) | never |

- **Outreach is human-send only (v1).** App composes + logs; it **never auto-sends**.
  Automated sequences are a later, gated phase (consent + DNC + CAN-SPAM + TCPA).
- **LinkedIn:** Mike has a **full LinkedIn Recruiter seat**. Risk accepted but managed —
  assisted capture is ToS-safe (human-operated); official **RSC** is the partner-gated next step;
  raw scraping is last-resort only behind written counsel sign-off.
- Every candidate keeps **provenance**; build DSAR/delete handling before any real PII lands.

---

## 8. Decisions log
- Local-first PGlite (Docker absent); team build = swap to hosted Postgres, no schema change.
- Outreach v1 = compose + log + track; **no auto-send**.
- Pipeline/ATS-lite + outreach IN scope (reversed the original sourcing-only non-goal).
- Aesthetic: clean light "refined utilitarian"; IBM Plex (self-hosted); blue primary, green Pursue.
- FL single-state pilot first; expand state-by-state.

---

## 9. Planning docs (full detail)
- `/Users/mike/Desktop/First Agent/output/candidate-sourcing-tool/PLAN.md` — product/backend spec v1.1 (sources tiers, compliance/EEOC, roadmap §12).
- `…/FRONTEND-SPEC.md` — UI/UX design spec.
- `…/KICKOFF-PROMPT.md` — original build kickoff prompt.

---

## 10. Suggested next step
**Recruiter CSV bulk import** — LinkedIn Recruiter can export a project to CSV; build a bulk
importer (reuse `buildLinkedInCandidate` + the per-segment scorer) so a whole project loads,
scored, with click-throughs — scaling the one-at-a-time capture. Then RSC API skeleton, then
reporting polish. The live FL DFS connector stays gated on the Phase-0 public-records review.
