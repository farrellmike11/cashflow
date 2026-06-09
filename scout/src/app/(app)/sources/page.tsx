import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { listSources } from "@/lib/queries";
import { SOURCE_CATALOG } from "@/lib/sources/catalog";
import { cx, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Sources" };
export const dynamic = "force-dynamic";

const STATUS_CLS: Record<string, string> = {
  live: "bg-pursue-soft text-pursue-deep",
  next: "bg-primary-soft text-primary-deep",
  later: "bg-canvas text-ink-muted",
  excluded: "bg-danger-soft text-danger",
};

export default async function SourcesPage() {
  const ingest = await listSources();
  const ingestByKey = new Map(ingest.map((s) => [s.key, s]));

  return (
    <>
      <PageHeader
        title="Sources"
        subtitle="Compliance-tiered source catalog — the posture is the product"
      />
      <div className="space-y-6 px-8 py-6">
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-[11px] font-medium uppercase tracking-wider text-ink-faint">
                <th className="px-4 py-2.5">Source</th>
                <th className="px-4 py-2.5">Segments</th>
                <th className="px-4 py-2.5">Tier</th>
                <th className="px-4 py-2.5">How</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Last ingest</th>
              </tr>
            </thead>
            <tbody>
              {SOURCE_CATALOG.map((s) => {
                const stats = ingestByKey.get(s.key);
                return (
                  <tr
                    key={s.key}
                    className="border-b border-line/70 align-top last:border-b-0"
                  >
                    <td className="max-w-72 px-4 py-3">
                      <p className="font-medium">{s.name}</p>
                      <p className="mt-0.5 text-[13px] text-ink-faint">
                        {s.statusNote}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-[13px] text-ink-muted">
                      {s.segments}
                    </td>
                    <td className="px-4 py-3 font-mono text-[13px] text-ink-muted">
                      {s.tier}
                    </td>
                    <td className="max-w-56 px-4 py-3 text-[13px] text-ink-muted">
                      {s.how}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cx(
                          "inline-flex rounded-md px-1.5 py-0.5 text-xs font-medium",
                          STATUS_CLS[s.status]
                        )}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[13px] text-ink-muted">
                      {stats?.lastIngestAt
                        ? `${timeAgo(stats.lastIngestAt)} · ${stats.lastIngestCount}`
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-ink-faint">
            Operating rules
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-muted">
            <li>
              <strong className="font-medium text-ink">Human-send only.</strong>{" "}
              Scout composes and logs outreach; it never auto-sends. Automated
              sequences are a later, gated phase (consent + DNC + CAN-SPAM + TCPA).
            </li>
            <li>
              <strong className="font-medium text-ink">EEOC allowlist.</strong>{" "}
              Scoring accepts only allowlisted, role-relevant signals — protected
              characteristics and proxies have no key, so they cannot score.
            </li>
            <li>
              <strong className="font-medium text-ink">Provenance + retention.</strong>{" "}
              Every candidate records source, method, operator, and fetch time,
              with an 18-month retention horizon. Build DSAR/delete handling
              before any real PII lands.
            </li>
            <li>
              <strong className="font-medium text-ink">LinkedIn ladder.</strong>{" "}
              Official RSC API (partner-gated) → paid-seat assisted capture
              (throttled, human-operated) → raw scraping only as last resort
              behind written counsel sign-off.
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
