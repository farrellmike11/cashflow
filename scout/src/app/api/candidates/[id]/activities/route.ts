import { randomUUID } from "node:crypto";
import { z } from "zod";
import { err, handleRouteError, limited, ok, parseBody } from "@/lib/api";
import { db } from "@/lib/db/client";
import { activities } from "@/lib/db/schema";
import { getCandidateRow } from "@/lib/queries";

const Body = z.object({
  type: z.enum(["note", "outreach"]),
  body: z.string().min(1).max(5000),
  channel: z.string().max(40).optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const blocked = limited(req, "activities");
    if (blocked) return blocked;

    const parsed = await parseBody(req, Body);
    if (!parsed.ok) return parsed.response;

    const candidate = await getCandidateRow(id);
    if (!candidate) return err(404, "Candidate not found");

    const now = new Date();
    const row = {
      id: randomUUID(),
      candidateId: id,
      type: parsed.data.type,
      channel: parsed.data.channel ?? null,
      body: parsed.data.body,
      createdAt: now,
      createdBy: "user",
    };
    await db.insert(activities).values(row);

    return ok(
      {
        id: row.id,
        type: row.type,
        channel: row.channel,
        body: row.body,
        createdAt: now.toISOString(),
        createdBy: row.createdBy,
      },
      201
    );
  } catch (e) {
    return handleRouteError("POST /api/candidates/[id]/activities", e);
  }
}
