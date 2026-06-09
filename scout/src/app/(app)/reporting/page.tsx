import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import {
  type ScoreTier,
  SEGMENTS,
  SOURCE_LABEL,
  STAGE_LABEL,
  STAGES,
} from "@/lib/constants";
import { reportingStats } from "@/lib/queries";
import { cx } from "@/lib/utils";

export const metadata: Metadata = { title: "Reporting" };
export const dynamic = "force-dynamic";

const TIER_META: Array<{ tier: ScoreTier; label: string; cls: string }> = [
  { tier: "green", label: "80–100", cls: "bg-score-green-soft text-score-green" },
  { tier: "blue", label: "70–79", cls: "bg-score-blue-soft text-score-blue" },
  { tier: "amber", label: "60–69", cls: "bg-score-amber-soft text-score-amber" },
  { tier: "gray", label: "< 60", cls: "bg-score-gray-soft text-score-gray" },
];

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-5 py-4">
      <p className="text-[13px] text-ink-muted">{label}</p>
      <p className="mt-1 font-mono text-2xl font-medium tabular-nums tracking-tight">
        {value}
      </p>
      {hint ? <p className="mt-0.5 text-xs text-ink-faint">{hint}</p> : null}
    </div>
  );
}

export default async function ReportingPage() {
  const stats = await reportingStats();
  const decided = stats.decisions.pursue + stats.decisions.pass;
  const pursueRate = decided
    ? Math.round((stats.decisions.pursue / decided) * 100)
    : 0;
  const maxStage = Math.max(1, ...STAGES.map((s) => stats.byStage[s]));

  return (
    <>
      <PageHeader title="Reporting" subtitle="Live funnel — refreshes on load" />
      <div className="space-y-6 px-8 py-6">
        {/* Headline stats */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Candidates" value={String(stats.total)} />
          <StatCard
            label="Pursuing"
            value={String(stats.decisions.pursue)}
            hint={decided ? `${pursueRate}% of decided` : undefined}
          />
          <StatCard label="Passed" value={String(stats.decisions.pass)} />
          <StatCard label="Undecided" value={String(stats.decisions.undecided)} />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Funnel */}
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="mb-4 text-[13px] font-semibold uppercase tracking-wider text-ink-faint">
              Pipeline funnel
            </h2>
            <div className="space-y-2.5">
              {STAGES.map((s) => (
                <div key={s} className="flex items-center gap-3">
                  <span className="w-24 shrink-0 text-[13px] text-ink-muted">
                    {STAGE_LABEL[s]}
                  </span>
                  <span className="h-5 flex-1 overflow-hidden rounded bg-canvas">
                    <span
                      className={cx(
                        "block h-full rounded",
                        s === "passed" ? "bg-score-gray/50" : "bg-primary"
                      )}
                      style={{
                        width: `${Math.round((stats.byStage[s] / maxStage) * 100)}%`,
                      }}
                    />
                  </span>
                  <span className="w-8 shrink-0 text-right font-mono text-[13px] tabular-nums text-ink-muted">
                    {stats.byStage[s]}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <div className="space-y-6">
            {/* Segments */}
            <section className="rounded-xl border border-line bg-surface p-5">
              <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-ink-faint">
                Segments
              </h2>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
                    <th className="pb-2">Segment</th>
                    <th className="pb-2 text-right">Candidates</th>
                    <th className="pb-2 text-right">Avg score</th>
                    <th className="pb-2 text-right">Pursued</th>
                    <th className="pb-2 text-right">Active</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.segments.map((s) => (
                    <tr key={s.segment} className="border-t border-line/70">
                      <td className="py-2 font-medium">
                        S{s.segment} {SEGMENTS[s.segment].name}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums">
                        {s.count}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums">
                        {s.avgScore}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums">
                        {s.pursued}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums">
                        {s.active}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* Score tiers */}
            <section className="rounded-xl border border-line bg-surface p-5">
              <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-ink-faint">
                Score distribution
              </h2>
              <div className="grid grid-cols-4 gap-3">
                {TIER_META.map(({ tier, label, cls }) => (
                  <div key={tier} className={cx("rounded-lg px-3 py-2.5", cls)}>
                    <p className="font-mono text-xl font-medium tabular-nums">
                      {stats.tiers[tier]}
                    </p>
                    <p className="text-xs opacity-80">{label}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Sources */}
            <section className="rounded-xl border border-line bg-surface p-5">
              <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-ink-faint">
                By source
              </h2>
              <ul className="space-y-1.5 text-sm">
                {stats.sources.map((s) => (
                  <li key={s.source} className="flex justify-between">
                    <span className="text-ink-muted">
                      {SOURCE_LABEL[s.source] ?? s.source}
                    </span>
                    <span className="font-mono tabular-nums">{s.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
