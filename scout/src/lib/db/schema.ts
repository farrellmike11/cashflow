import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

// Single candidate DB shared by the discovery engine and the pipeline CRM.

export const candidates = pgTable(
  "candidates",
  {
    id: text("id").primaryKey(),

    // Identity
    fullName: text("full_name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    city: text("city"),
    state: text("state"),
    crdNumber: text("crd_number"),
    nmlsId: text("nmls_id"),
    npn: text("npn"),
    flLicenseNumbers: text("fl_license_numbers").array().notNull().default([]),
    currentEmployer: text("current_employer"),
    currentTitle: text("current_title"),

    // Classification
    segment: integer("segment").notNull(), // 1 = Licensed, 2 = Seller
    source: text("source").notNull(),
    status: text("status").notNull().default("PASSIVE"), // ACTIVE | PASSIVE

    // Provenance — every candidate keeps a paper trail of where they came from
    sourceUrl: text("source_url"),
    profileUrl: text("profile_url"),
    ingestMethod: text("ingest_method").notNull(), // bulk_download | api | human_export | scrape
    operator: text("operator"),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }),

    // Retention / compliance
    ingestedAt: timestamp("ingested_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    retentionUntil: timestamp("retention_until", { withTimezone: true }).notNull(),
    legalBasis: text("legal_basis")
      .notNull()
      .default("legitimate_interest_recruiting"),
    deletionState: text("deletion_state").notNull().default("none"), // none | requested | deleted

    // Scoring (transparent + versioned)
    subscores: jsonb("subscores").notNull().$type<Record<string, number>>(),
    totalScore: integer("total_score").notNull(),
    scoreVersion: text("score_version").notNull(),

    // Pipeline
    decision: text("decision"), // pass | pursue | null (undecided)
    pipelineStage: text("pipeline_stage").notNull().default("sourced"),
    stageEnteredAt: timestamp("stage_entered_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    nextActionDue: timestamp("next_action_due", { withTimezone: true }),
    owner: text("owner"),

    // Dedup — strong-id keys first, name+geo fallback (see lib/dedup.ts)
    dedupKeys: text("dedup_keys").array().notNull().default([]),
  },
  (t) => [
    index("candidates_stage_idx").on(t.pipelineStage),
    index("candidates_segment_idx").on(t.segment),
    index("candidates_score_idx").on(t.totalScore),
    index("candidates_normalized_name_idx").on(t.normalizedName),
    index("candidates_decision_idx").on(t.decision),
  ]
);

export const candidateStage = pgTable(
  "candidate_stage",
  {
    id: text("id").primaryKey(),
    candidateId: text("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "cascade" }),
    stage: text("stage").notNull(),
    enteredAt: timestamp("entered_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    exitedAt: timestamp("exited_at", { withTimezone: true }),
    movedBy: text("moved_by"),
  },
  (t) => [index("candidate_stage_candidate_idx").on(t.candidateId)]
);

export const tasks = pgTable(
  "tasks",
  {
    id: text("id").primaryKey(),
    candidateId: text("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }),
    done: boolean("done").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [index("tasks_candidate_idx").on(t.candidateId)]
);

export const activities = pgTable(
  "activities",
  {
    id: text("id").primaryKey(),
    candidateId: text("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // note | outreach
    channel: text("channel"), // linkedin_inmail | linkedin_message | email | phone
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdBy: text("created_by"),
  },
  (t) => [index("activities_candidate_idx").on(t.candidateId)]
);

export const doNotContact = pgTable("do_not_contact", {
  id: text("id").primaryKey(),
  // A dedup key (npn:…, fl:…, li:…, ng:…) — checked on every import.
  key: text("key").notNull().unique(),
  reason: text("reason"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sources = pgTable("sources", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(), // fl-dfs | fl-dbpr | linkedin | …
  name: text("name").notNull(),
  segment: integer("segment"), // 1 | 2 | null = both
  tier: text("tier").notNull(), // A–E compliance tier
  method: text("method").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  notes: text("notes"),
  lastIngestAt: timestamp("last_ingest_at", { withTimezone: true }),
  lastIngestCount: integer("last_ingest_count").notNull().default(0),
  totalIngested: integer("total_ingested").notNull().default(0),
});
