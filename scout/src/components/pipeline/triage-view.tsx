"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { type Decision, type Stage } from "@/lib/constants";
import { SEGMENT1_RUBRIC, SEGMENT2_RUBRIC } from "@/lib/scoring/rubrics";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ExternalIcon,
  UndoIcon,
} from "../icons";
import {
  ScoreBar,
  ScoreChip,
  SegmentBadge,
  SourceTag,
  StatusDot,
} from "./bits";
import type { ApiResult, CandidateRow } from "./types";

async function postDecision(
  id: string,
  body: { decision: Decision | "clear"; previousStage?: Stage }
): Promise<void> {
  const res = await fetch(`/api/candidates/${id}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as ApiResult<unknown>;
  if (!json.ok) throw new Error(json.error.message);
}

type Decided = { row: CandidateRow; decision: Decision };

export function TriageView({ queue }: { queue: CandidateRow[] }) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [history, setHistory] = useState<Decided[]>([]);
  const [exitDir, setExitDir] = useState<-1 | 1>(1);
  const [error, setError] = useState<string | null>(null);

  const current = queue[idx];
  const total = queue.length;

  const decide = useCallback(
    (decision: Decision) => {
      const row = queue[idx];
      if (!row) return;
      setError(null);
      setExitDir(decision === "pass" ? -1 : 1);
      setHistory((h) => [...h, { row, decision }]);
      setIdx((i) => i + 1);
      postDecision(row.id, { decision }).catch(() => {
        // Put the card back so nothing is silently lost.
        setHistory((h) => h.filter((d) => d.row.id !== row.id));
        setIdx((i) => Math.max(0, i - 1));
        setError(`Could not save ${row.fullName} — try again`);
      });
    },
    [idx, queue]
  );

  const undo = useCallback(() => {
    const last = history[history.length - 1];
    if (!last) return;
    setError(null);
    setExitDir(last.decision === "pass" ? -1 : 1);
    setHistory((h) => h.slice(0, -1));
    setIdx((i) => Math.max(0, i - 1));
    postDecision(last.row.id, {
      decision: "clear",
      previousStage: last.row.pipelineStage,
    }).catch(() => setError("Undo failed — refresh to see current state"));
  }, [history]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") decide("pass");
      else if (e.key === "ArrowRight") decide("pursue");
      else if (e.key === "u" || e.key === "U") undo();
      else if (e.key === "Escape") router.push("/pipeline");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decide, router, undo]);

  const stats = useMemo(() => {
    let pursued = 0;
    let passed = 0;
    for (const d of history) {
      if (d.decision === "pursue") pursued += 1;
      else passed += 1;
    }
    return { pursued, passed };
  }, [history]);

  const rubric = current?.segment === 1 ? SEGMENT1_RUBRIC : SEGMENT2_RUBRIC;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-4 border-b border-line bg-surface px-8 py-4">
        <h1 className="text-base font-semibold tracking-tight">Focus triage</h1>
        <span className="text-[13px] text-ink-muted">
          {Math.min(idx + 1, total)} of {total} · sourced &amp; undecided
        </span>
        <div className="h-1.5 max-w-64 flex-1 overflow-hidden rounded-full bg-canvas">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-200"
            style={{ width: total ? `${(idx / total) * 100}%` : "100%" }}
          />
        </div>
        <Link
          href="/pipeline"
          className="ml-auto text-[13px] font-medium text-ink-muted hover:text-ink"
        >
          Exit <kbd className="ml-1 rounded border border-line-strong bg-canvas px-1.5 font-mono text-[11px]">esc</kbd>
        </Link>
      </div>

      {error ? (
        <p className="bg-danger-soft px-8 py-2 text-[13px] text-danger">{error}</p>
      ) : null}

      {/* Card */}
      <div className="grid flex-1 place-items-center overflow-hidden px-8 py-6">
        <AnimatePresence mode="popLayout" custom={exitDir}>
          {current ? (
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: exitDir * 320, rotate: exitDir * 2.5 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="w-full max-w-xl rounded-2xl border border-line bg-surface p-8 shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    {current.profileUrl ? (
                      <a
                        href={current.profileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-2xl font-semibold tracking-tight hover:text-primary hover:underline"
                      >
                        {current.fullName}
                        <ExternalIcon width={16} height={16} className="text-ink-faint" />
                      </a>
                    ) : (
                      <span className="text-2xl font-semibold tracking-tight">
                        {current.fullName}
                      </span>
                    )}
                    <StatusDot status={current.status} />
                  </div>
                  <p className="mt-1 text-[15px] text-ink-muted">
                    {[current.currentTitle, current.currentEmployer]
                      .filter(Boolean)
                      .join(" · ") || "No role on file"}
                  </p>
                  <p className="mt-0.5 text-sm text-ink-faint">
                    {[current.city, current.state].filter(Boolean).join(", ")}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <SegmentBadge segment={current.segment} />
                    <SourceTag source={current.source} />
                  </div>
                </div>
                <ScoreChip score={current.totalScore} size="lg" />
              </div>

              <div className="mt-6 space-y-2 border-t border-line pt-5">
                {rubric.map((c) => (
                  <ScoreBar
                    key={c.key}
                    label={c.label}
                    points={current.subscores[c.key] ?? 0}
                    weight={c.weight}
                    totalScore={current.totalScore}
                  />
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center"
            >
              <p className="text-2xl font-semibold tracking-tight">
                Queue clear
              </p>
              <p className="mt-2 text-ink-muted">
                {stats.pursued} pursued · {stats.passed} passed this session
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                {history.length > 0 ? (
                  <button
                    onClick={undo}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-line px-3.5 text-sm font-medium text-ink-muted transition-colors hover:bg-surface"
                  >
                    <UndoIcon width={14} height={14} /> Undo last
                  </button>
                ) : null}
                <Link
                  href="/pipeline"
                  className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-deep"
                >
                  Back to pipeline
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Controls */}
      {current ? (
        <div className="flex items-center justify-center gap-3 border-t border-line bg-surface px-8 py-5">
          <button
            onClick={() => decide("pass")}
            className="inline-flex h-11 w-44 items-center justify-center gap-2 rounded-xl border border-danger/30 bg-danger-soft text-sm font-semibold text-danger transition-colors hover:border-danger/50"
          >
            <ArrowLeftIcon width={15} height={15} /> Pass
            <kbd className="rounded border border-danger/20 px-1.5 font-mono text-[11px] font-normal">←</kbd>
          </button>
          <button
            onClick={undo}
            disabled={history.length === 0}
            className="grid size-11 place-items-center rounded-xl border border-line text-ink-muted transition-colors hover:bg-canvas disabled:opacity-40"
            title="Undo (u)"
          >
            <UndoIcon width={16} height={16} />
          </button>
          <button
            onClick={() => decide("pursue")}
            className="inline-flex h-11 w-44 items-center justify-center gap-2 rounded-xl bg-pursue text-sm font-semibold text-white transition-colors hover:bg-pursue-deep"
          >
            Pursue <ArrowRightIcon width={15} height={15} />
            <kbd className="rounded border border-white/30 px-1.5 font-mono text-[11px] font-normal">→</kbd>
          </button>
        </div>
      ) : null}
    </div>
  );
}
