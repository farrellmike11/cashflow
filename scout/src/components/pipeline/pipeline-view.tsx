"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  type Decision,
  type Segment,
  STAGE_LABEL,
  STAGES,
  type Stage,
} from "@/lib/constants";
import { cx } from "@/lib/utils";
import { CheckIcon, ExternalIcon, XIcon } from "../icons";
import {
  EmptyState,
  ScoreChip,
  SegmentBadge,
  SourceTag,
  StageBadge,
  StatusDot,
} from "./bits";
import { DetailPanel } from "./detail-panel";
import type { ApiResult, CandidateRow } from "./types";

type Toast = {
  key: number;
  message: string;
  tone: "default" | "error";
  undo?: () => void;
};

async function postDecision(
  id: string,
  body: { decision: Decision | "clear"; previousStage?: Stage }
): Promise<CandidateRow> {
  const res = await fetch(`/api/candidates/${id}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as ApiResult<CandidateRow>;
  if (!json.ok) throw new Error(json.error.message);
  return json.data;
}

export function PipelineView({ initialRows }: { initialRows: CandidateRow[] }) {
  const [rows, setRows] = useState(initialRows);
  const [tab, setTab] = useState<"all" | Stage>("all");
  const [segment, setSegment] = useState<0 | Segment>(0);
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(new Set<string>());

  const updateRow = useCallback((row: CandidateRow) => {
    setRows((prev) => prev.map((r) => (r.id === row.id ? row : r)));
  }, []);

  const showToast = useCallback(
    (message: string, undo?: () => void, tone: Toast["tone"] = "default") => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      setToast({ key: Date.now(), message, undo, tone });
      toastTimer.current = setTimeout(() => setToast(null), 6000);
    },
    []
  );

  const undoDecision = useCallback(
    async (prev: CandidateRow) => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      setToast(null);
      updateRow({ ...prev, decision: null });
      try {
        const row = await postDecision(prev.id, {
          decision: "clear",
          previousStage: prev.pipelineStage,
        });
        updateRow(row);
      } catch {
        showToast("Undo failed — refresh to see current state", undefined, "error");
      }
    },
    [showToast, updateRow]
  );

  const decide = useCallback(
    async (c: CandidateRow, decision: Decision) => {
      if (inFlight.current.has(c.id) || c.decision === decision) return;
      inFlight.current.add(c.id);
      const optimisticStage: Stage =
        decision === "pass"
          ? "passed"
          : c.pipelineStage === "sourced" || c.pipelineStage === "passed"
            ? "pursuing"
            : c.pipelineStage;
      updateRow({ ...c, decision, pipelineStage: optimisticStage });
      try {
        const row = await postDecision(c.id, { decision });
        updateRow(row);
        showToast(
          `${c.fullName} → ${decision === "pass" ? "Passed" : "Pursuing"}`,
          () => void undoDecision(c)
        );
      } catch (e) {
        updateRow(c);
        showToast(
          e instanceof Error ? e.message : "Could not save decision",
          undefined,
          "error"
        );
      } finally {
        inFlight.current.delete(c.id);
      }
    },
    [showToast, undoDecision, updateRow]
  );

  // Counts respect search + segment so the tabs describe what you'd see.
  const scoped = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (segment !== 0 && r.segment !== segment) return false;
      if (!needle) return true;
      return [r.fullName, r.currentEmployer, r.currentTitle, r.city]
        .filter((v): v is string => Boolean(v))
        .some((v) => v.toLowerCase().includes(needle));
    });
  }, [q, rows, segment]);

  const byStage = useMemo(() => {
    const counts = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<
      Stage,
      number
    >;
    for (const r of scoped) counts[r.pipelineStage] += 1;
    return counts;
  }, [scoped]);

  const visible = useMemo(
    () => (tab === "all" ? scoped : scoped.filter((r) => r.pipelineStage === tab)),
    [scoped, tab]
  );

  return (
    <div className="px-8 py-6">
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, employer, title…"
          className="h-9 w-72 rounded-lg border border-line bg-surface px-3 text-sm placeholder:text-ink-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        <div className="flex items-center rounded-lg border border-line bg-surface p-0.5">
          {([0, 1, 2] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSegment(s)}
              className={cx(
                "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
                segment === s
                  ? "bg-primary-soft text-primary-deep"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {s === 0 ? "All segments" : s === 1 ? "S1 Licensed" : "S2 Seller"}
            </button>
          ))}
        </div>
        <p className="ml-auto text-[13px] text-ink-faint">
          {visible.length} shown
        </p>
      </div>

      {/* Stage tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-line">
        {(["all", ...STAGES] as const).map((s) => {
          const active = tab === s;
          const n = s === "all" ? scoped.length : byStage[s];
          return (
            <button
              key={s}
              onClick={() => setTab(s)}
              className={cx(
                "-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-[13px] font-medium transition-colors",
                active
                  ? "border-primary text-primary-deep"
                  : "border-transparent text-ink-muted hover:text-ink"
              )}
            >
              {s === "all" ? "All" : STAGE_LABEL[s]}
              <span
                className={cx(
                  "rounded-md px-1.5 py-px font-mono text-[11px] tabular-nums",
                  active ? "bg-primary-soft" : "bg-canvas"
                )}
              >
                {n}
              </span>
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-surface">
        {visible.length === 0 ? (
          <EmptyState
            title="No candidates match"
            hint="Adjust the stage, segment, or search — or ingest more in Discovery."
          />
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-line text-[11px] font-medium uppercase tracking-wider text-ink-faint">
                <th className="px-4 py-2.5">Candidate</th>
                <th className="px-4 py-2.5">Location</th>
                <th className="px-4 py-2.5">Segment</th>
                <th className="px-4 py-2.5">Source</th>
                <th className="px-4 py-2.5 text-right">Score</th>
                <th className="px-4 py-2.5">Stage</th>
                <th className="px-4 py-2.5 text-right">Decision</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setOpenId(c.id)}
                  className="cursor-pointer border-b border-line/70 transition-colors last:border-b-0 hover:bg-canvas/60"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {c.profileUrl ? (
                        <a
                          href={c.profileUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-medium text-ink hover:text-primary hover:underline"
                          title="Open source profile"
                        >
                          {c.fullName}
                          <ExternalIcon
                            width={12}
                            height={12}
                            className="text-ink-faint"
                          />
                        </a>
                      ) : (
                        <span className="font-medium">{c.fullName}</span>
                      )}
                      <StatusDot status={c.status} />
                    </div>
                    <p className="mt-0.5 truncate text-[13px] text-ink-muted">
                      {[c.currentTitle, c.currentEmployer]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-[13px] text-ink-muted">
                    {[c.city, c.state].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <SegmentBadge segment={c.segment} />
                  </td>
                  <td className="px-4 py-3">
                    <SourceTag source={c.source} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ScoreChip score={c.totalScore} />
                  </td>
                  <td className="px-4 py-3">
                    <StageBadge stage={c.pipelineStage} />
                  </td>
                  <td className="px-4 py-3">
                    <div
                      className="flex items-center justify-end gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        title="Pass"
                        onClick={() => void decide(c, "pass")}
                        className={cx(
                          "grid size-7 place-items-center rounded-md border transition-colors",
                          c.decision === "pass"
                            ? "border-danger/40 bg-danger-soft text-danger"
                            : "border-line text-ink-faint hover:border-danger/40 hover:bg-danger-soft hover:text-danger"
                        )}
                      >
                        <XIcon width={14} height={14} />
                      </button>
                      <button
                        title="Pursue"
                        onClick={() => void decide(c, "pursue")}
                        className={cx(
                          "grid size-7 place-items-center rounded-md border transition-colors",
                          c.decision === "pursue"
                            ? "border-pursue/40 bg-pursue-soft text-pursue-deep"
                            : "border-line text-ink-faint hover:border-pursue/40 hover:bg-pursue-soft hover:text-pursue-deep"
                        )}
                      >
                        <CheckIcon width={14} height={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Detail panel */}
      <AnimatePresence>
        {openId ? (
          <DetailPanel
            key={openId}
            candidateId={openId}
            onClose={() => setOpenId(null)}
            onRowUpdate={updateRow}
          />
        ) : null}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            key={toast.key}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            className={cx(
              "fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-lg px-4 py-2.5 text-sm text-white shadow-lg",
              toast.tone === "error" ? "bg-danger-deep" : "bg-ink"
            )}
          >
            <span>{toast.message}</span>
            {toast.undo ? (
              <button
                onClick={toast.undo}
                className="font-medium text-sky-300 hover:text-sky-200"
              >
                Undo
              </button>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
