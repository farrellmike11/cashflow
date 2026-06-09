// Outreach drafting — template-based, composed locally, HUMAN-SEND ONLY.
// The app never auto-sends; the recruiter copies the draft into LinkedIn or
// email and then logs it. Drafts reference role/license facts only — the
// EEOC allowlist discipline applies to outreach copy too.

export type OutreachChannel = "linkedin_inmail" | "linkedin_message" | "email";

export const OUTREACH_CHANNELS: Array<{ key: OutreachChannel; label: string }> = [
  { key: "linkedin_inmail", label: "LinkedIn InMail" },
  { key: "linkedin_message", label: "LinkedIn message" },
  { key: "email", label: "Email" },
];

export type OutreachCandidate = {
  fullName: string;
  currentTitle?: string | null;
  currentEmployer?: string | null;
  city?: string | null;
  segment: number;
};

export type OutreachDraft = { subject?: string; body: string };

function firstName(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] ?? "there";
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

export function composeOutreachDraft(
  c: OutreachCandidate,
  channel: OutreachChannel
): OutreachDraft {
  const name = firstName(c.fullName);
  const role = c.currentTitle
    ? c.currentEmployer
      ? `your work as ${c.currentTitle} at ${c.currentEmployer}`
      : `your work as ${c.currentTitle}`
    : "your background";
  const place = c.city ? ` in ${c.city}` : "";

  const hook =
    c.segment === 1
      ? `I came across ${role}${place} and your licensing track record stood out.`
      : `I came across ${role}${place} — a proven sales track record like yours is exactly what we look for.`;

  const pitch =
    c.segment === 1
      ? "We're building out a team of experienced advisors here in Florida — planning-led, with real support behind the practice. Your experience suggests you'd hit the ground running."
      : "We develop strong salespeople into licensed financial advisors — we sponsor the licensing and pair you with an established practice while you ramp.";

  const ask =
    "Would you be open to a short intro call in the next week or two? Happy to work around your schedule.";

  const signature = "Mike Farrell\nCorporate Development";

  const body = `Hi ${name},\n\n${hook}\n\n${pitch}\n\n${ask}\n\n${signature}`;

  if (channel === "linkedin_message") {
    // Plain messages have no subject and should stay short.
    return {
      body: `Hi ${name} — ${hook} ${ask.replace("Would you", "Would you")}\n\n${signature.split("\n")[0]}`,
    };
  }

  const subject =
    c.segment === 1
      ? "Advisor opportunity — your licensing experience"
      : "From sales to financial advising — an idea";

  return { subject, body };
}
