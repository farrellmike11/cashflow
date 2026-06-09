CREATE TABLE "activities" (
	"id" text PRIMARY KEY NOT NULL,
	"candidate_id" text NOT NULL,
	"type" text NOT NULL,
	"channel" text,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text
);
--> statement-breakpoint
CREATE TABLE "candidate_stage" (
	"id" text PRIMARY KEY NOT NULL,
	"candidate_id" text NOT NULL,
	"stage" text NOT NULL,
	"entered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"exited_at" timestamp with time zone,
	"moved_by" text
);
--> statement-breakpoint
CREATE TABLE "candidates" (
	"id" text PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"normalized_name" text NOT NULL,
	"city" text,
	"state" text,
	"crd_number" text,
	"nmls_id" text,
	"npn" text,
	"fl_license_numbers" text[] DEFAULT '{}' NOT NULL,
	"current_employer" text,
	"current_title" text,
	"segment" integer NOT NULL,
	"source" text NOT NULL,
	"status" text DEFAULT 'PASSIVE' NOT NULL,
	"source_url" text,
	"profile_url" text,
	"ingest_method" text NOT NULL,
	"operator" text,
	"fetched_at" timestamp with time zone,
	"ingested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"retention_until" timestamp with time zone NOT NULL,
	"legal_basis" text DEFAULT 'legitimate_interest_recruiting' NOT NULL,
	"deletion_state" text DEFAULT 'none' NOT NULL,
	"subscores" jsonb NOT NULL,
	"total_score" integer NOT NULL,
	"score_version" text NOT NULL,
	"decision" text,
	"pipeline_stage" text DEFAULT 'sourced' NOT NULL,
	"stage_entered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"next_action_due" timestamp with time zone,
	"owner" text,
	"dedup_keys" text[] DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "do_not_contact" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "do_not_contact_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"segment" integer,
	"tier" text NOT NULL,
	"method" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"notes" text,
	"last_ingest_at" timestamp with time zone,
	"last_ingest_count" integer DEFAULT 0 NOT NULL,
	"total_ingested" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "sources_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"candidate_id" text NOT NULL,
	"title" text NOT NULL,
	"due_at" timestamp with time zone,
	"done" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_candidate_id_candidates_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "public"."candidates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "candidate_stage" ADD CONSTRAINT "candidate_stage_candidate_id_candidates_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "public"."candidates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_candidate_id_candidates_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "public"."candidates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activities_candidate_idx" ON "activities" USING btree ("candidate_id");--> statement-breakpoint
CREATE INDEX "candidate_stage_candidate_idx" ON "candidate_stage" USING btree ("candidate_id");--> statement-breakpoint
CREATE INDEX "candidates_stage_idx" ON "candidates" USING btree ("pipeline_stage");--> statement-breakpoint
CREATE INDEX "candidates_segment_idx" ON "candidates" USING btree ("segment");--> statement-breakpoint
CREATE INDEX "candidates_score_idx" ON "candidates" USING btree ("total_score");--> statement-breakpoint
CREATE INDEX "candidates_normalized_name_idx" ON "candidates" USING btree ("normalized_name");--> statement-breakpoint
CREATE INDEX "candidates_decision_idx" ON "candidates" USING btree ("decision");--> statement-breakpoint
CREATE INDEX "tasks_candidate_idx" ON "tasks" USING btree ("candidate_id");