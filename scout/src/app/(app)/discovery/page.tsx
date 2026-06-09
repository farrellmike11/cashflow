import type { Metadata } from "next";
import { AddLinkedInForm } from "@/components/add-linkedin-form";
import { PageHeader } from "@/components/page-header";
import { SOURCE_LABEL } from "@/lib/constants";
import { listSources } from "@/lib/queries";
import { formatDate, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Discovery" };
export const dynamic = "force-dynamic";

export default async function DiscoveryPage() {
  const sources = await listSources();
  const bulk = sources.filter((s) => s.key !== "linkedin");

  return (
    <>
      <PageHeader
        title="Discovery"
        subtitle="Multi-source ingest → normalize → dedupe → score"
      />
      <div className="grid gap-6 px-8 py-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* LinkedIn assisted capture */}
        <section className="rounded-xl border border-line bg-surface p-6">
          <h2 className="text-base font-semibold tracking-tight">
            LinkedIn assisted capture
          </h2>
          <p className="mt-1 mb-5 text-sm text-ink-muted">
            Read the profile from your Recruiter seat, enter the facts — Scout
            normalizes, dedupes, scores, and files the candidate under Sourced
            with a click-through to the real profile.
          </p>
          <AddLinkedInForm />
        </section>

        {/* Bulk sources */}
        <div className="space-y-4">
          {bulk.map((s) => (
            <section
              key={s.key}
              className="rounded-xl border border-line bg-surface p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold tracking-tight">
                  {SOURCE_LABEL[s.key] ?? s.key}
                </h3>
                <span className="rounded-md bg-pursue-soft px-1.5 py-0.5 text-[11px] font-medium text-pursue-deep">
                  Tier {s.tier}
                </span>
              </div>
              <p className="mt-1 text-[13px] text-ink-muted">{s.name}</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">
                <dt className="text-ink-faint">Method</dt>
                <dd className="font-mono text-xs">{s.method}</dd>
                <dt className="text-ink-faint">Last ingest</dt>
                <dd>
                  {s.lastIngestAt
                    ? `${timeAgo(s.lastIngestAt)} · ${s.lastIngestCount} candidates`
                    : "—"}
                </dd>
                <dt className="text-ink-faint">Total ingested</dt>
                <dd>{s.totalIngested}</dd>
              </dl>
            </section>
          ))}
          <p className="rounded-xl border border-dashed border-line-strong px-4 py-3 text-[13px] leading-relaxed text-ink-faint">
            Bulk ingest currently runs from sample fixtures via{" "}
            <code className="font-mono text-xs">pnpm db:seed</code>. Live
            connectors are gated on the Phase-0 public-records review
            ({formatDate(new Date().toISOString())} status: sample data only).
          </p>
        </div>
      </div>
    </>
  );
}
