"use client";

import { motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import {
  type Decision,
  SOURCE_LABEL,
  STAGE_LABEL,
  STAGES,
  type Stage,
} from "@/lib/constants";
import {
  OUTREACH_CHANNELS,
  type OutreachChannel,
} from "@/lib/outreach";
import { SEGMENT1_RUBRIC, SEGMENT2_RUBRIC } from "@/lib/scoring/rubrics";
import { cx, formatDate, timeAgo } from "@/lib/utils";
import { CheckIcon, CopyIcon, ExternalIcon, PlusIcon, XIcon } from "../icons";
import {
  ScoreBar,
  ScoreChip,
  SegmentBadge,
  SourceTag,
  Spinner,
  StageBadge,
  StatusDot,
} from "./bits";
import type {
  ApiResult,
  CandidateDetail,
  CandidateRow,
  TaskItem,
} from "./types";

type Tab = "notes" | "tasks" | "outreach";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const json = (await res.json()) as ApiResult<T>;
  if (!json.ok) throw new Error(json.error.message);
  return json.data;
}

function post<T>(url: string, body: unknown, method = "POST"): Promise<T> {
  return api<T>(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function DetailPanel({
  candidateId,
  onClose,
  onRowUpdate,
}: {
  candidateId: string;
  onClose: () => void;
  onRowUpdate: (row: CandidateRow) => void;
}) {
  const [detail, setDetail] = useState<CandidateDetail | null>(null);
  const [tab, setTab] = useState<Tab>("notes");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [note, setNote] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [channel, setChannel] = useState<OutreachChannel>("linkedin_inmail");
  const [draftSubject, setDraftSubject] = useState<string | null>(null);
  const [draftBody, setDraftBody] = useState("");
  const [copied, setCopied] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);
  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    api<CandidateDetail>(`/api/candidates/${candidateId}`)
      .then((d) => {
        if (!cancelled) setDetail(d);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load candidate");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [candidateId, reloadKey]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const run = useCallback(
    async (fn: () => Promise<void>) => {
      setBusy(true);
      setError(null);
      try {
        await fn();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Request failed");
      } finally {
        setBusy(false);
      }
    },
    []
  );

  const decide = (decision: Decision) =>
    run(async () => {
      const row = await post<CandidateRow>(
        `/api/candidates/${candidateId}/decision`,
        { decision }
      );
      onRowUpdate(row);
      refresh();
    });

  const setStage = (stage: Stage) =>
    run(async () => {
      const row = await post<CandidateRow>(
        `/api/candidates/${candidateId}/stage`,
        { stage }
      );
      onRowUpdate(row);
      refresh();
    });

  const addNote = () =>
    run(async () => {
      if (!note.trim()) return;
      await post(`/api/candidates/${candidateId}/activities`, {
        type: "note",
        body: note.trim(),
      });
      setNote("");
      refresh();
    });

  const addTask = () =>
    run(async () => {
      if (!taskTitle.trim()) return;
      await post(`/api/candidates/${candidateId}/tasks`, {
        title: taskTitle.trim(),
        ...(taskDue ? { dueAt: new Date(`${taskDue}T12:00:00`).toISOString() } : {}),
      });
      setTaskTitle("");
      setTaskDue("");
      refresh();
    });

  const toggleTask = (t: TaskItem) =>
    run(async () => {
      await post(
        `/api/candidates/${candidateId}/tasks`,
        { taskId: t.id, done: !t.done },
        "PATCH"
      );
      refresh();
    });

  const generateDraft = () =>
    run(async () => {
      const draft = await post<{ subject?: string; body: string }>(
        `/api/candidates/${candidateId}/outreach/draft`,
        { channel }
      );
      setDraftSubject(draft.subject ?? null);
      setDraftBody(draft.body);
    });

  const copyDraft = async () => {
    const text = draftSubject
      ? `Subject: ${draftSubject}\n\n${draftBody}`
      : draftBody;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const logOutreach = () =>
    run(async () => {
      if (!draftBody.trim()) return;
      await post(`/api/candidates/${candidateId}/activities`, {
        type: "outreach",
        channel,
        body: draftSubject
          ? `Subject: ${draftSubject}\n\n${draftBody}`
          : draftBody,
      });
      setDraftSubject(null);
      setDraftBody("");
      refresh();
    });

  const rubric =
    detail?.segment === 1 ? SEGMENT1_RUBRIC : SEGMENT2_RUBRIC;
  const notes = detail?.activities.filter((a) => a.type === "note") ?? [];
  const outreachLog =
    detail?.activities.filter((a) => a.type === "outreach") ?? [];

  return (
    <>
      <motion.div
        className="fixed inset-0 z-40 bg-ink/25"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={onClose}
      />
      <motion.aside
        className="fixed right-0 top-0 z-50 flex h-dvh w-[500px] max-w-[94vw] flex-col bg-surface shadow-2xl"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "tween", duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
      >
        {!detail ? (
          <div className="grid flex-1 place-items-center">
            <Spinner />
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="border-b border-line px-6 pb-4 pt-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    {detail.profileUrl ? (
                      <a
                        href={detail.profileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-lg font-semibold tracking-tight hover:text-primary hover:underline"
                        title="Open source profile"
                      >
                        {detail.fullName}
                        <ExternalIcon width={14} height={14} className="text-ink-faint" />
                      </a>
                    ) : (
                      <span className="text-lg font-semibold tracking-tight">
                        {detail.fullName}
                      </span>
                    )}
                    <StatusDot status={detail.status} />
                  </div>
                  <p className="mt-0.5 text-sm text-ink-muted">
                    {[detail.currentTitle, detail.currentEmployer]
                      .filter(Boolean)
                      .join(" · ") || "No role on file"}
                    {detail.city
                      ? ` — ${[detail.city, detail.state].filter(Boolean).join(", ")}`
                      : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <SegmentBadge segment={detail.segment} />
                    <StageBadge stage={detail.pipelineStage} />
                    <SourceTag source={detail.source} />
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <button
                    onClick={onClose}
                    className="grid size-7 place-items-center rounded-md text-ink-faint transition-colors hover:bg-canvas hover:text-ink"
                    title="Close (Esc)"
                  >
                    <XIcon width={15} height={15} />
                  </button>
                  <ScoreChip score={detail.totalScore} size="lg" />
                </div>
              </div>

              {/* Decision + stage */}
              <div className="mt-4 flex items-center gap-2">
                <button
                  disabled={busy}
                  onClick={() => void decide("pass")}
                  className={cx(
                    "inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border text-[13px] font-medium transition-colors disabled:opacity-50",
                    detail.decision === "pass"
                      ? "border-danger/40 bg-danger-soft text-danger"
                      : "border-line text-ink-muted hover:border-danger/40 hover:bg-danger-soft hover:text-danger"
                  )}
                >
                  <XIcon width={13} height={13} /> Pass
                </button>
                <button
                  disabled={busy}
                  onClick={() => void decide("pursue")}
                  className={cx(
                    "inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border text-[13px] font-medium transition-colors disabled:opacity-50",
                    detail.decision === "pursue"
                      ? "border-pursue/40 bg-pursue-soft text-pursue-deep"
                      : "border-line text-ink-muted hover:border-pursue/40 hover:bg-pursue-soft hover:text-pursue-deep"
                  )}
                >
                  <CheckIcon width={13} height={13} /> Pursue
                </button>
                <select
                  value={detail.pipelineStage}
                  disabled={busy}
                  onChange={(e) => void setStage(e.target.value as Stage)}
                  className="h-8 rounded-lg border border-line bg-surface px-2 text-[13px] text-ink-muted focus:border-primary focus:outline-none"
                  title="Move stage"
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>
                      {STAGE_LABEL[s]}
                    </option>
                  ))}
                </select>
              </div>
              {error ? (
                <p className="mt-2 text-[13px] text-danger">{error}</p>
              ) : null}
            </div>

            <div className="flex-1 overflow-y-auto">
              {/* Score breakdown */}
              <section className="border-b border-line px-6 py-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold uppercase tracking-wider text-ink-faint">
                    Score breakdown
                  </h3>
                  <span className="font-mono text-[11px] text-ink-faint">
                    {detail.scoreVersion}
                  </span>
                </div>
                <div className="space-y-2">
                  {rubric.map((c) => (
                    <ScoreBar
                      key={c.key}
                      label={c.label}
                      points={detail.subscores[c.key] ?? 0}
                      weight={c.weight}
                      totalScore={detail.totalScore}
                    />
                  ))}
                </div>
              </section>

              {/* Provenance */}
              <section className="border-b border-line px-6 py-4">
                <h3 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-ink-faint">
                  Provenance
                </h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                  <dt className="text-ink-faint">Source</dt>
                  <dd>
                    {SOURCE_LABEL[detail.source] ?? detail.source}
                    <span className="text-ink-faint"> · {detail.ingestMethod}</span>
                  </dd>
                  <dt className="text-ink-faint">Operator</dt>
                  <dd>{detail.operator ?? "—"}</dd>
                  <dt className="text-ink-faint">Captured</dt>
                  <dd>{formatDate(detail.fetchedAt)}</dd>
                  <dt className="text-ink-faint">Ingested</dt>
                  <dd>{formatDate(detail.ingestedAt)}</dd>
                  <dt className="text-ink-faint">Retain until</dt>
                  <dd>{formatDate(detail.retentionUntil)}</dd>
                  <dt className="text-ink-faint">IDs</dt>
                  <dd className="font-mono text-xs">
                    {[
                      detail.npn ? `NPN ${detail.npn}` : null,
                      ...detail.flLicenseNumbers.map((l) => `FL ${l}`),
                      detail.crdNumber ? `CRD ${detail.crdNumber}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </dd>
                  {detail.sourceUrl ? (
                    <>
                      <dt className="text-ink-faint">Record</dt>
                      <dd>
                        <a
                          href={detail.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          Open source record
                          <ExternalIcon width={11} height={11} />
                        </a>
                      </dd>
                    </>
                  ) : null}
                </dl>
                {detail.stageHistory.length > 1 ? (
                  <div className="mt-3 border-t border-line/70 pt-2.5">
                    <p className="mb-1.5 text-xs text-ink-faint">Stage history</p>
                    <ul className="space-y-1 text-[13px] text-ink-muted">
                      {detail.stageHistory.slice(0, 5).map((h) => (
                        <li key={h.id} className="flex justify-between">
                          <span>{STAGE_LABEL[h.stage]}</span>
                          <span className="text-ink-faint">
                            {timeAgo(h.enteredAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>

              {/* Tabs */}
              <div className="flex border-b border-line px-6">
                {(
                  [
                    ["notes", `Notes${notes.length ? ` (${notes.length})` : ""}`],
                    [
                      "tasks",
                      `Tasks${detail.tasks.length ? ` (${detail.tasks.length})` : ""}`,
                    ],
                    [
                      "outreach",
                      `Outreach${outreachLog.length ? ` (${outreachLog.length})` : ""}`,
                    ],
                  ] as Array<[Tab, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setTab(key)}
                    className={cx(
                      "-mb-px border-b-2 px-3 py-2.5 text-[13px] font-medium transition-colors",
                      tab === key
                        ? "border-primary text-primary-deep"
                        : "border-transparent text-ink-muted hover:text-ink"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <section className="px-6 py-4">
                {tab === "notes" ? (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Add a note…"
                        rows={2}
                        className="flex-1 resize-none rounded-lg border border-line bg-surface px-3 py-2 text-sm placeholder:text-ink-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <button
                        disabled={busy || !note.trim()}
                        onClick={() => void addNote()}
                        className="self-end rounded-lg bg-primary px-3 py-2 text-[13px] font-medium text-white transition-colors hover:bg-primary-deep disabled:opacity-50"
                      >
                        Add
                      </button>
                    </div>
                    {notes.length === 0 ? (
                      <p className="py-4 text-center text-[13px] text-ink-faint">
                        No notes yet.
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {notes.map((a) => (
                          <li
                            key={a.id}
                            className="rounded-lg border border-line/70 bg-canvas/50 px-3 py-2"
                          >
                            <p className="whitespace-pre-wrap text-sm">{a.body}</p>
                            <p className="mt-1 text-xs text-ink-faint">
                              {timeAgo(a.createdAt)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}

                {tab === "tasks" ? (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <input
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        placeholder="New task…"
                        className="h-9 flex-1 rounded-lg border border-line bg-surface px-3 text-sm placeholder:text-ink-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <input
                        type="date"
                        value={taskDue}
                        onChange={(e) => setTaskDue(e.target.value)}
                        className="h-9 rounded-lg border border-line bg-surface px-2 text-[13px] text-ink-muted focus:border-primary focus:outline-none"
                      />
                      <button
                        disabled={busy || !taskTitle.trim()}
                        onClick={() => void addTask()}
                        className="grid size-9 place-items-center rounded-lg bg-primary text-white transition-colors hover:bg-primary-deep disabled:opacity-50"
                        title="Add task"
                      >
                        <PlusIcon width={15} height={15} />
                      </button>
                    </div>
                    {detail.tasks.length === 0 ? (
                      <p className="py-4 text-center text-[13px] text-ink-faint">
                        No tasks yet.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {detail.tasks.map((t) => {
                          const overdue =
                            !t.done && t.dueAt && new Date(t.dueAt) < new Date();
                          return (
                            <li
                              key={t.id}
                              className="flex items-center gap-2.5 rounded-lg border border-line/70 px-3 py-2"
                            >
                              <input
                                type="checkbox"
                                checked={t.done}
                                onChange={() => void toggleTask(t)}
                                className="size-4 accent-pursue"
                              />
                              <span
                                className={cx(
                                  "flex-1 text-sm",
                                  t.done && "text-ink-faint line-through"
                                )}
                              >
                                {t.title}
                              </span>
                              {t.dueAt ? (
                                <span
                                  className={cx(
                                    "text-xs",
                                    overdue ? "font-medium text-danger" : "text-ink-faint"
                                  )}
                                >
                                  {formatDate(t.dueAt)}
                                </span>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                ) : null}

                {tab === "outreach" ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <select
                        value={channel}
                        onChange={(e) => setChannel(e.target.value as OutreachChannel)}
                        className="h-9 rounded-lg border border-line bg-surface px-2 text-[13px] focus:border-primary focus:outline-none"
                      >
                        {OUTREACH_CHANNELS.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <button
                        disabled={busy}
                        onClick={() => void generateDraft()}
                        className="h-9 rounded-lg bg-primary px-3 text-[13px] font-medium text-white transition-colors hover:bg-primary-deep disabled:opacity-50"
                      >
                        Generate draft
                      </button>
                      <p className="ml-auto text-[11px] text-ink-faint">
                        Human-send only
                      </p>
                    </div>

                    {draftBody ? (
                      <div className="space-y-2">
                        {draftSubject !== null ? (
                          <input
                            value={draftSubject}
                            onChange={(e) => setDraftSubject(e.target.value)}
                            className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-primary focus:outline-none"
                            placeholder="Subject"
                          />
                        ) : null}
                        <textarea
                          value={draftBody}
                          onChange={(e) => setDraftBody(e.target.value)}
                          rows={9}
                          className="w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 text-sm leading-relaxed focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => void copyDraft()}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-[13px] font-medium text-ink-muted transition-colors hover:bg-canvas"
                          >
                            <CopyIcon width={13} height={13} />
                            {copied ? "Copied" : "Copy"}
                          </button>
                          <button
                            disabled={busy}
                            onClick={() => void logOutreach()}
                            className="inline-flex h-8 items-center rounded-lg bg-pursue px-3 text-[13px] font-medium text-white transition-colors hover:bg-pursue-deep disabled:opacity-50"
                          >
                            Log as sent
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {outreachLog.length === 0 ? (
                      <p className="py-4 text-center text-[13px] text-ink-faint">
                        No outreach logged yet.
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {outreachLog.map((a) => (
                          <li
                            key={a.id}
                            className="rounded-lg border border-line/70 bg-canvas/50 px-3 py-2"
                          >
                            <p className="text-xs font-medium text-ink-muted">
                              {OUTREACH_CHANNELS.find((c) => c.key === a.channel)
                                ?.label ?? a.channel ?? "Outreach"}
                              <span className="font-normal text-ink-faint">
                                {" "}
                                · {timeAgo(a.createdAt)}
                              </span>
                            </p>
                            <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-[13px] text-ink-muted">
                              {a.body}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
              </section>
            </div>
          </>
        )}
      </motion.aside>
    </>
  );
}
