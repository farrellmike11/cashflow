import { err, handleRouteError, ok } from "@/lib/api";
import { getCandidateDetail } from "@/lib/queries";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const detail = await getCandidateDetail(id);
    if (!detail) return err(404, "Candidate not found");
    return ok(detail);
  } catch (e) {
    return handleRouteError("GET /api/candidates/[id]", e);
  }
}
