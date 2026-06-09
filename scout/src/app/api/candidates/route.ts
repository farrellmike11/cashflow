import { err, handleRouteError, ok } from "@/lib/api";
import { type Segment, type Stage, STAGES } from "@/lib/constants";
import { listCandidates } from "@/lib/queries";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const stageParam = url.searchParams.get("stage");
    const segmentParam = url.searchParams.get("segment");
    const q = url.searchParams.get("q") ?? undefined;

    let stage: Stage | undefined;
    if (stageParam) {
      if (!(STAGES as readonly string[]).includes(stageParam)) {
        return err(422, `Unknown stage "${stageParam}"`);
      }
      stage = stageParam as Stage;
    }

    let segment: Segment | undefined;
    if (segmentParam) {
      if (segmentParam !== "1" && segmentParam !== "2") {
        return err(422, `Unknown segment "${segmentParam}"`);
      }
      segment = Number(segmentParam) as Segment;
    }

    const rows = await listCandidates({ stage, segment, q });
    return ok(rows);
  } catch (e) {
    return handleRouteError("GET /api/candidates", e);
  }
}
