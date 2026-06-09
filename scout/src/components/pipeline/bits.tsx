// Small presentational pieces shared by pipeline views.

import {
  type ScoreTier,
  scoreTier,
  SEGMENTS,
  type Segment,
  SOURCE_LABEL,
  STAGE_LABEL,
  type Stage,
} from "@/lib/constants";
import { cx } from "@/lib/utils";

const TIER_CHIP: Record<ScoreTier, string> = {
  green: "bg-score-green-soft text-score-green",
  blue: "bg-score-blue-soft text-score-blue",
  amber: "bg-score-amber-soft text-score-amber",
  gray: "bg-score-gray-soft text-score-gray",
};

const TIER_BAR: Record<ScoreTier, string> = {
  green: "bg-score-green",
  blue: "bg-score-blue",
  amber: "bg-score-amber",
  gray: "bg-score-gray",
};

export function ScoreChip({
  score,
  size = "sm",
}: {
  score: number;
  size?: "sm" | "lg";
}) {
  const tier = scoreTier(score);
  return (
    <span
      className={cx(
        "inline-flex items-center justify-center rounded-md font-mono font-medium tabular-nums",
        TIER_CHIP[tier],
        size === "sm" ? "h-6 min-w-9 px-1.5 text-[13px]" : "h-8 min-w-12 px-2 text-base"
      )}
      title={`Fit score ${score}/100`}
    >
      {score}
    </span>
  );
}

export function ScoreBar({
  label,
  points,
  weight,
  totalScore,
}: {
  label: string;
  points: number;
  weight: number;
  totalScore: number;
}) {
  const tier = scoreTier(totalScore);
  const pct = weight > 0 ? Math.round((points / weight) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-32 shrink-0 truncate text-[13px] text-ink-muted">
        {label}
      </span>
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas">
        <span
          className={cx("block h-full rounded-full", TIER_BAR[tier])}
          style={{ width: `${pct}%` }}
        />
      </span>
      <span className="w-12 shrink-0 text-right font-mono text-xs tabular-nums text-ink-muted">
        {points}/{weight}
      </span>
    </div>
  );
}

export function SegmentBadge({ segment }: { segment: Segment }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border border-line px-1.5 py-0.5 text-xs font-medium text-ink-muted"
      title={SEGMENTS[segment].blurb}
    >
      <span
        className={cx(
          "size-1.5 rounded-full",
          segment === 1 ? "bg-primary" : "bg-score-amber"
        )}
      />
      S{segment} {SEGMENTS[segment].name}
    </span>
  );
}

export function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium",
        stage === "passed"
          ? "bg-canvas text-ink-faint"
          : stage === "hired"
            ? "bg-pursue-soft text-pursue-deep"
            : stage === "sourced"
              ? "bg-canvas text-ink-muted"
              : "bg-primary-soft text-primary-deep"
      )}
    >
      {STAGE_LABEL[stage]}
    </span>
  );
}

export function SourceTag({ source }: { source: string }) {
  return (
    <span className="font-mono text-xs text-ink-faint">
      {SOURCE_LABEL[source] ?? source}
    </span>
  );
}

export function StatusDot({ status }: { status: "ACTIVE" | "PASSIVE" }) {
  if (status !== "ACTIVE") return null;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md bg-pursue-soft px-1.5 py-0.5 text-[11px] font-medium text-pursue-deep"
      title="Active job seeker"
    >
      <span className="size-1.5 rounded-full bg-pursue" />
      Active
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cx(
        "inline-block size-4 animate-spin rounded-full border-2 border-line border-t-primary",
        className
      )}
      aria-label="Loading"
    />
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 py-16 text-center">
      <p className="text-sm font-medium text-ink-muted">{title}</p>
      {hint ? <p className="text-sm text-ink-faint">{hint}</p> : null}
    </div>
  );
}
