import assert from "node:assert/strict";
import { test } from "node:test";
import { composeOutreachDraft } from "../src/lib/outreach";

const seg1 = {
  fullName: "Daniela Reyes",
  currentTitle: "Insurance Agent",
  currentEmployer: "New York Life",
  city: "Orlando",
  segment: 1,
};

const seg2 = {
  fullName: "Miguel Santana",
  currentTitle: "Broker Associate",
  currentEmployer: "Keller Williams",
  city: "Orlando",
  segment: 2,
};

test("inmail/email drafts have a subject; plain messages do not", () => {
  assert.ok(composeOutreachDraft(seg1, "linkedin_inmail").subject);
  assert.ok(composeOutreachDraft(seg1, "email").subject);
  assert.equal(composeOutreachDraft(seg1, "linkedin_message").subject, undefined);
});

test("draft greets by first name and references role facts only", () => {
  const draft = composeOutreachDraft(seg1, "linkedin_inmail");
  assert.ok(draft.body.startsWith("Hi Daniela"));
  assert.ok(draft.body.includes("Insurance Agent"));
  assert.ok(draft.body.includes("New York Life"));
});

test("segment 2 pitch is develop-and-license; segment 1 is lateral", () => {
  const s1 = composeOutreachDraft(seg1, "email").body;
  const s2 = composeOutreachDraft(seg2, "email").body;
  assert.ok(/experienced advisors/i.test(s1));
  assert.ok(/licens/i.test(s2));
  assert.ok(/sales/i.test(s2));
});

test("handles missing role fields without leaking placeholders", () => {
  const draft = composeOutreachDraft(
    { fullName: "Pat Doe", segment: 1 },
    "linkedin_message"
  );
  assert.ok(draft.body.includes("your background"));
  assert.ok(!draft.body.includes("undefined"));
  assert.ok(!draft.body.includes("null"));
});
