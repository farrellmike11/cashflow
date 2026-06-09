import { eq } from "drizzle-orm";
import { z } from "zod";
import { err, handleRouteError, limited, ok, parseBody } from "@/lib/api";
import { STAGES } from "@/lib/constants";
import { db } from "@/lib/db/client";
import { candidates } from "@/lib/db/schema";
import { getCandidateRow, moveCandidateStage } from "@/lib/queries";

const Body = z.object({
  // "clear" reverts an inline decision (undo toast).
  decision: z.enum(["pass", "pursue", "clear"]),
  previousStage: z.enum(STAGES).optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const blocked = limited(req, "decision");
    if (blocked) return blocked;

    const parsed = await parseBody(req, Body);
    if (!parsed.ok) return parsed.response;
    const { decision, previousStage } = parsed.data;

    const current = await getCandidateRow(id);
    if (!current) return err(404, "Candidate not found");

    if (decision === "clear") {
      await db
        .update(candidates)
        .set({ decision: null })
        .where(eq(candidates.id, id));
      await moveCandidateStage(id, previousStage ?? "sourced", "user");
    } else {
      await db
        .update(candidates)
        .set({ decision })
        .where(eq(candidates.id, id));
      if (decision === "pass") {
        await moveCandidateStage(id, "passed", "user");
      } else {
        // Pursue: promote sourced/passed candidates; never regress someone
        // already deeper in the pipeline.
        const promote =
          current.pipelineStage === "sourced" ||
          current.pipelineStage === "passed";
        if (promote) await moveCandidateStage(id, "pursuing", "user");
      }
    }

    const updated = await getCandidateRow(id);
    return ok(updated);
  } catch (e) {
    return handleRouteError("POST /api/candidates/[id]/decision", e);
  }
}
