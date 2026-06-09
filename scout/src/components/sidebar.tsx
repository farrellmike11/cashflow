"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/utils";
import {
  BoltIcon,
  DiscoveryIcon,
  PipelineIcon,
  ReportingIcon,
  SourcesIcon,
} from "./icons";

const NAV = [
  { href: "/pipeline", label: "Pipeline", icon: PipelineIcon },
  { href: "/discovery", label: "Discovery", icon: DiscoveryIcon },
  { href: "/reporting", label: "Reporting", icon: ReportingIcon },
  { href: "/sources", label: "Sources", icon: SourcesIcon },
] as const;

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-line bg-surface">
      <div className="flex items-center gap-2.5 px-5 pb-5 pt-6">
        <span className="grid size-7 place-items-center rounded-lg bg-primary text-sm font-semibold text-white">
          S
        </span>
        <span className="text-[17px] font-semibold tracking-tight">Scout</span>
      </div>

      <nav className="flex flex-col gap-0.5 px-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={cx(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary-soft text-primary-deep"
                  : "text-ink-muted hover:bg-canvas hover:text-ink"
              )}
            >
              <Icon width={16} height={16} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 px-3">
        <p className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-faint">
          Modes
        </p>
        <Link
          href="/pipeline/review"
          className={cx(
            "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            pathname === "/pipeline/review"
              ? "bg-primary-soft text-primary-deep"
              : "text-ink-muted hover:bg-canvas hover:text-ink"
          )}
        >
          <BoltIcon width={16} height={16} />
          Focus triage
        </Link>
      </div>

      <div className="mt-auto border-t border-line px-5 py-4">
        <p className="text-xs text-ink-faint">FL pilot · local-first</p>
        <p className="mt-0.5 text-xs text-ink-faint">
          Outreach is human-send only
        </p>
      </div>
    </aside>
  );
}
