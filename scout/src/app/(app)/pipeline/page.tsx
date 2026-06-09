import type { Metadata } from "next";
import Link from "next/link";
import { BoltIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { PipelineView } from "@/components/pipeline/pipeline-view";
import { listCandidates, stageCounts } from "@/lib/queries";

export const metadata: Metadata = { title: "Pipeline" };
export const dynamic = "force-dynamic";

export default async function PipelinePage() {
  const [rows, counts] = await Promise.all([listCandidates(), stageCounts()]);

  return (
    <>
      <PageHeader
        title="Pipeline"
        subtitle={`${counts.total} candidates · sorted by fit score`}
      >
        <Link
          href="/pipeline/review"
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-deep"
        >
          <BoltIcon width={15} height={15} />
          Focus triage
        </Link>
      </PageHeader>
      <PipelineView initialRows={rows} />
    </>
  );
}
