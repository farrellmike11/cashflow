import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { err, handleRouteError, limited, ok, parseBody } from "@/lib/api";
import { db } from "@/lib/db/client";
import { candidates, tasks } from "@/lib/db/schema";
import { getCandidateRow } from "@/lib/queries";

const CreateBody = z.object({
  title: z.string().min(1).max(300),
  dueAt: z.iso.datetime({ offset: true }).optional(),
});

const ToggleBody = z.object({
  taskId: z.string().min(1),
  done: z.boolean(),
});

/** Keep candidates.next_action_due = earliest open task due date. */
async function syncNextActionDue(candidateId: string): Promise<void> {
  const open = await db
    .select({ dueAt: tasks.dueAt })
    .from(tasks)
    .where(and(eq(tasks.candidateId, candidateId), eq(tasks.done, false)));
  const dues = open
    .map((t) => t.dueAt)
    .filter((d): d is Date => d !== null)
    .sort((a, b) => a.getTime() - b.getTime());
  await db
    .update(candidates)
    .set({ nextActionDue: dues[0] ?? null })
    .where(eq(candidates.id, candidateId));
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const blocked = limited(req, "tasks");
    if (blocked) return blocked;

    const parsed = await parseBody(req, CreateBody);
    if (!parsed.ok) return parsed.response;

    const candidate = await getCandidateRow(id);
    if (!candidate) return err(404, "Candidate not found");

    const now = new Date();
    const row = {
      id: randomUUID(),
      candidateId: id,
      title: parsed.data.title,
      dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
      done: false,
      createdAt: now,
      completedAt: null,
    };
    await db.insert(tasks).values(row);
    await syncNextActionDue(id);

    return ok(
      {
        id: row.id,
        title: row.title,
        dueAt: row.dueAt ? row.dueAt.toISOString() : null,
        done: false,
        createdAt: now.toISOString(),
        completedAt: null,
      },
      201
    );
  } catch (e) {
    return handleRouteError("POST /api/candidates/[id]/tasks", e);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const blocked = limited(req, "tasks");
    if (blocked) return blocked;

    const parsed = await parseBody(req, ToggleBody);
    if (!parsed.ok) return parsed.response;

    const now = new Date();
    const updated = await db
      .update(tasks)
      .set({
        done: parsed.data.done,
        completedAt: parsed.data.done ? now : null,
      })
      .where(and(eq(tasks.id, parsed.data.taskId), eq(tasks.candidateId, id)))
      .returning();

    const task = updated[0];
    if (!task) return err(404, "Task not found");
    await syncNextActionDue(id);

    return ok({
      id: task.id,
      title: task.title,
      dueAt: task.dueAt ? task.dueAt.toISOString() : null,
      done: task.done,
      createdAt: task.createdAt.toISOString(),
      completedAt: task.completedAt ? task.completedAt.toISOString() : null,
    });
  } catch (e) {
    return handleRouteError("PATCH /api/candidates/[id]/tasks", e);
  }
}
