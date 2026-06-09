import type { Metadata } from "next";
import { TriageView } from "@/components/pipeline/triage-view";
import { listCandidates } from "@/lib/queries";

export const metadata: Metadata = { title: "Focus triage" };
export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const queue = await listCandidates({ stage: "sourced", undecidedOnly: true });
  return <TriageView queue={queue} />;
}
