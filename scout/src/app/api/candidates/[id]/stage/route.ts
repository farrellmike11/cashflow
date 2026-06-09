import { z } from "zod";
import { err, handleRouteError, limited, ok, parseBody } from "@/lib/api";
import { STAGES } from "@/lib/constants";
import { getCandidateRow, moveCandidateStage } from "@/lib/queries";

const Body = z.object({ stage: z.enum(STAGES) });

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const blocked = limited(req, "stage");
    if (blocked) return blocked;

    const parsed = await parseBody(req, Body);
    if (!parsed.ok) return parsed.response;

    const current = await getCandidateRow(id);
    if (!current) return err(404, "Candidate not found");

    if (current.pipelineStage !== parsed.data.stage) {
      await moveCandidateStage(id, parsed.data.stage, "user");
    }

    const updated = await getCandidateRow(id);
    return ok(updated);
  } catch (e) {
    return handleRouteError("POST /api/candidates/[id]/stage", e);
  }
}
