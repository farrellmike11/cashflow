# Scout

Internal, local-first **recruiting app** that **finds, scores, and tracks** candidates
for insurance-sales / financial-planning advisor roles. Replaces a low-quality inbound
service with **targeted outbound**: high-signal public licensing data → per-segment
fit scoring → engagement via LinkedIn Recruiter. The score is the conversion lever.

Two halves on one candidate DB:

1. **Discovery engine** — multi-source ingest → normalize → dedupe → score.
2. **Pipeline CRM (ATS-lite)** — stages, candidate detail, notes/tasks, outreach
   compose+log (human-send only), reporting.

Two candidate **segments**, scored with **separate rubrics** (never shared):

- **Segment 1 — Licensed** (s1-v1): experienced/licensed laterals.
  License status 25 · Tenure 20 · Designations 20 · Geography 15 · Clean record 20.
- **Segment 2 — Seller** (s2-v1): proven sellers, not-yet-licensed.
  Quota role 30 · Tenure 20 · Progression 20 · Adjacent license 20 · Active seeker 10.

> 🔒 **EEOC hard rule:** scoring accepts ONLY normalized 0..1 signals for allowlisted
> keys (`src/lib/scoring/rubrics.ts`). Protected characteristics and proxies have no
> key, so they cannot score. Do not widen an allowlist without an EEOC review.

## Stack

Next 16 (App Router) · React 19 · TypeScript strict · Tailwind v4 · Drizzle +
**PGlite** (embedded Postgres — no Docker) · zod · pino · motion · IBM Plex (self-hosted).

## Run it

```bash
cd scout
pnpm install

# DB setup (regenerate first only when the schema changed)
pnpm db:generate          # drizzle-kit generate
pnpm db:migrate           # apply migrations
pnpm db:seed              # idempotent reseed — 40 synthetic candidates

pnpm dev                  # http://localhost:3200  (/ redirects to /pipeline)
```

### Checks (definition of done)

```bash
pnpm typecheck            # tsc --noEmit
pnpm lint                 # eslint .
pnpm test                 # node --import tsx --test tests/*.test.ts
```

### ⚠️ Environment gotchas

- **PGlite is single-writer.** Stop the dev server before running `db:migrate` /
  `db:seed` (they open the same `./.pglite` dir). Restart dev after.
- **`tsx` scripts don't resolve the `@/` alias** → files under `src/lib/**` and
  `scripts/**` use **relative imports**; app/components use `@/`.
- `src/lib/db/client.ts` inits PGlite **lazily** (Proxy) so Next's multi-worker
  build doesn't open the DB many times and collide.
- To graduate to a hosted team DB, swap `src/lib/db/client.ts` for node-postgres
  at `DATABASE_URL` — schema/queries unchanged.
- On machines where `pnpm exec`/`pnpm run` misbehave (corepack quirk), call
  binaries directly: `./node_modules/.bin/<tool>`.

## File map

```
src/
  env.ts                     zod env (fail-fast); instrumentation.ts validates at boot
  lib/
    constants.ts             STAGES, SEGMENTS, SOURCE_LABEL, score tiers (client-safe)
    db/schema.ts             candidates, candidate_stage, tasks, activities,
                             do_not_contact, sources (+ indexes)
    db/client.ts             PGlite + Drizzle (lazy Proxy, global-cached)
    scoring/rubrics.ts       SEGMENT1/2 rubrics + EEOC allowlists (versioned)
    scoring/score.ts         scoreSegment1/2 — pure, 0..100, throws on non-allowlisted keys
    sources/fl-dfs.ts        FL DFS adapter   (Seg 1, Tier A, bulk CSV)
    sources/fl-dbpr.ts       FL DBPR adapter  (Seg 2, Tier A, bulk CSV)
    sources/linkedin.ts      buildLinkedInCandidate() — assisted capture
    sources/{types,signals,catalog}.ts
    dedup.ts                 dedupKeysFor / dedupe (strong-id first, name+geo fallback)
    queries.ts               list/detail/counts/reporting + stage moves
    api.ts logger.ts ratelimit.ts utils.ts outreach.ts
  app/
    (app)/pipeline           table + stage tabs + detail panel; review/ = focus triage
    (app)/discovery          LinkedIn assisted capture + bulk source status
    (app)/reporting          live funnel, segments, score tiers, sources
    (app)/sources            compliance-tiered source catalog + operating rules
    api/…                    health, candidates list/detail/decision/stage/
                             activities/tasks/outreach-draft, candidates/import
  components/                sidebar, icons, page-header, add-linkedin-form,
                             pipeline/{types,bits,pipeline-view,detail-panel,triage-view}
scripts/{migrate,seed}.ts · fixtures/*.csv · drizzle/ · tests/*.test.ts
```

`STAGES = sourced → pursuing → contacted → screening → interview → offer → hired → passed`
Score tiers: ≥80 green · 70–79 blue · 60–69 amber · <60 gray.

## Compliance posture (do not violate)

- **Outreach is human-send only (v1).** The app composes + logs; it never auto-sends.
- **LinkedIn ladder:** official RSC API (partner-gated) → paid-seat assisted capture
  (human-operated, throttled) → scraping last-resort only behind written counsel sign-off.
- General social (FB/IG/TikTok/X) and NIPR PDB are **excluded** — see `/sources`.
- Every candidate keeps **provenance** (source, method, operator, fetch time) and an
  18-month retention horizon. Build DSAR/delete handling before any real PII lands.
- Live FL DFS/DBPR connectors are **gated on the Phase-0 public-records review** —
  currently fed by synthetic fixtures only.

## Status

Phase-1 MVP rebuilt 2026-06-09 from `docs/HANDOFF.md` (original repo lived on a
local machine). Checks green: tsc · eslint · 38 tests. Seeded with 40 synthetic
candidates (24 FL DFS / 16 FL DBPR).

**Next:** Recruiter CSV bulk import → RSC API skeleton → reporting polish
(conversion %, time-in-stage) → live FL DFS connector (after Phase-0 review).
