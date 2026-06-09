"use client";

import Link from "next/link";
import { useState } from "react";
import type { Segment } from "@/lib/constants";
import { cx } from "@/lib/utils";
import type { ApiResult, CandidateRow } from "./pipeline/types";
import { ScoreChip } from "./pipeline/bits";

type Result =
  | { kind: "success"; row: CandidateRow }
  | { kind: "error"; message: string }
  | null;

const inputCls =
  "h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm placeholder:text-ink-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

function Field({
  label,
  children,
  span,
}: {
  label: string;
  children: React.ReactNode;
  span?: boolean;
}) {
  return (
    <label className={cx("block", span && "col-span-2")}>
      <span className="mb-1 block text-[13px] font-medium text-ink-muted">
        {label}
      </span>
      {children}
    </label>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-blue-600"
      />
      {label}
    </label>
  );
}

export function AddLinkedInForm() {
  const [segment, setSegment] = useState<Segment>(1);
  const [fullName, setFullName] = useState("");
  const [profileUrl, setProfileUrl] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("FL");
  const [employer, setEmployer] = useState("");
  const [title, setTitle] = useState("");

  // Segment 1 facts
  const [licenseActive, setLicenseActive] = useState(false);
  const [yearsLicensed, setYearsLicensed] = useState("");
  const [designations, setDesignations] = useState("");
  const [cleanRecord, setCleanRecord] = useState(true);

  // Segment 2 facts
  const [quotaRole, setQuotaRole] = useState<"none" | "partial" | "full">("full");
  const [yearsSelling, setYearsSelling] = useState("");
  const [progression, setProgression] = useState(false);
  const [adjacentLicense, setAdjacentLicense] = useState(false);
  const [activeSeeker, setActiveSeeker] = useState(false);

  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const payload: Record<string, unknown> = {
        profileUrl: profileUrl.trim(),
        fullName: fullName.trim(),
        segment,
        operator: "mike",
      };
      if (city.trim()) payload.city = city.trim();
      if (state.trim()) payload.state = state.trim().toUpperCase();
      if (employer.trim()) payload.currentEmployer = employer.trim();
      if (title.trim()) payload.currentTitle = title.trim();
      if (segment === 1) {
        payload.licenseActive = licenseActive;
        if (yearsLicensed) payload.yearsLicensed = Number(yearsLicensed);
        if (designations.trim()) payload.designations = designations.trim();
        payload.cleanRecord = cleanRecord;
      } else {
        payload.quotaRole = quotaRole;
        if (yearsSelling) payload.yearsSelling = Number(yearsSelling);
        payload.progression = progression;
        payload.adjacentLicense = adjacentLicense;
        payload.activeSeeker = activeSeeker;
      }

      const res = await fetch("/api/candidates/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiResult<CandidateRow>;
      if (!json.ok) {
        setResult({ kind: "error", message: json.error.message });
        return;
      }
      setResult({ kind: "success", row: json.data });
      setFullName("");
      setProfileUrl("");
      setEmployer("");
      setTitle("");
      setYearsLicensed("");
      setDesignations("");
      setYearsSelling("");
    } catch {
      setResult({ kind: "error", message: "Request failed — is the server up?" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {/* Segment toggle */}
      <div className="flex items-center rounded-lg border border-line bg-canvas p-0.5">
        {([1, 2] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSegment(s)}
            className={cx(
              "flex-1 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
              segment === s
                ? "bg-surface text-ink shadow-sm"
                : "text-ink-muted hover:text-ink"
            )}
          >
            {s === 1 ? "S1 · Licensed lateral" : "S2 · Proven seller"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Full name" span>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Jordan Avery"
            className={inputCls}
          />
        </Field>
        <Field label="LinkedIn profile URL" span>
          <input
            required
            value={profileUrl}
            onChange={(e) => setProfileUrl(e.target.value)}
            placeholder="https://www.linkedin.com/in/…"
            className={inputCls}
          />
        </Field>
        <Field label="City">
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Tampa"
            className={inputCls}
          />
        </Field>
        <Field label="State">
          <input
            value={state}
            onChange={(e) => setState(e.target.value)}
            maxLength={2}
            placeholder="FL"
            className={inputCls}
          />
        </Field>
        <Field label="Current employer">
          <input
            value={employer}
            onChange={(e) => setEmployer(e.target.value)}
            placeholder="Acme Financial"
            className={inputCls}
          />
        </Field>
        <Field label="Current title">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Financial Advisor"
            className={inputCls}
          />
        </Field>
      </div>

      <div className="rounded-lg border border-line bg-canvas/60 p-3">
        <p className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-ink-faint">
          {segment === 1 ? "Licensing facts" : "Sales facts"}
        </p>
        {segment === 1 ? (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Years licensed">
              <input
                type="number"
                min={0}
                max={60}
                value={yearsLicensed}
                onChange={(e) => setYearsLicensed(e.target.value)}
                placeholder="5"
                className={inputCls}
              />
            </Field>
            <Field label="Designations">
              <input
                value={designations}
                onChange={(e) => setDesignations(e.target.value)}
                placeholder="CFP, CLU"
                className={inputCls}
              />
            </Field>
            <div className="col-span-2 flex items-center gap-5">
              <Toggle
                label="License active"
                checked={licenseActive}
                onChange={setLicenseActive}
              />
              <Toggle
                label="Clean record"
                checked={cleanRecord}
                onChange={setCleanRecord}
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quota / commission role">
              <select
                value={quotaRole}
                onChange={(e) =>
                  setQuotaRole(e.target.value as "none" | "partial" | "full")
                }
                className={inputCls}
              >
                <option value="full">Fully commission / quota</option>
                <option value="partial">Partially incentive-based</option>
                <option value="none">Not a quota role</option>
              </select>
            </Field>
            <Field label="Years selling">
              <input
                type="number"
                min={0}
                max={60}
                value={yearsSelling}
                onChange={(e) => setYearsSelling(e.target.value)}
                placeholder="4"
                className={inputCls}
              />
            </Field>
            <div className="col-span-2 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Toggle
                label="Upward progression"
                checked={progression}
                onChange={setProgression}
              />
              <Toggle
                label="Adjacent license"
                checked={adjacentLicense}
                onChange={setAdjacentLicense}
              />
              <Toggle
                label="Actively looking"
                checked={activeSeeker}
                onChange={setActiveSeeker}
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-deep disabled:opacity-50"
        >
          {busy ? "Scoring…" : "Add candidate"}
        </button>
        <p className="text-xs text-ink-faint">
          Captured by you from a Recruiter seat — scored on ingest.
        </p>
      </div>

      {result?.kind === "success" ? (
        <div className="flex items-center gap-3 rounded-lg border border-pursue/30 bg-pursue-soft px-3.5 py-2.5 text-sm">
          <ScoreChip score={result.row.totalScore} />
          <span>
            <strong>{result.row.fullName}</strong> added to Sourced.
          </span>
          <Link
            href="/pipeline"
            className="ml-auto font-medium text-pursue-deep hover:underline"
          >
            Open pipeline →
          </Link>
        </div>
      ) : null}
      {result?.kind === "error" ? (
        <p className="rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
          {result.message}
        </p>
      ) : null}
    </form>
  );
}
