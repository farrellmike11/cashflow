import { z } from "zod";
import { err, handleRouteError, limited, ok, parseBody } from "@/lib/api";
import { composeOutreachDraft } from "@/lib/outreach";
import { getCandidateRow } from "@/lib/queries";

const Body = z.object({
  channel: z.enum(["linkedin_inmail", "linkedin_message", "email"]),
});

// Compose only — Scout NEVER auto-sends outreach. The recruiter copies the
// draft into LinkedIn/email themselves, then logs it as an activity.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const blocked = limited(req, "outreach-draft");
    if (blocked) return blocked;

    const parsed = await parseBody(req, Body);
    if (!parsed.ok) return parsed.response;

    const candidate = await getCandidateRow(id);
    if (!candidate) return err(404, "Candidate not found");

    const draft = composeOutreachDraft(
      {
        fullName: candidate.fullName,
        currentTitle: candidate.currentTitle,
        currentEmployer: candidate.currentEmployer,
        city: candidate.city,
        segment: candidate.segment,
      },
      parsed.data.channel
    );

    return ok(draft);
  } catch (e) {
    return handleRouteError("POST /api/candidates/[id]/outreach/draft", e);
  }
}
