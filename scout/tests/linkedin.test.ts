import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLinkedInCandidate } from "../src/lib/sources/linkedin";

test("segment 1 capture maps facts to allowlisted signals", () => {
  const c = buildLinkedInCandidate({
    profileUrl: "https://www.linkedin.com/in/jordan-avery/",
    fullName: "Jordan Avery",
    segment: 1,
    city: "Tampa",
    state: "FL",
    licenseActive: true,
    yearsLicensed: 5,
    designations: "CFP",
    cleanRecord: true,
  });

  assert.equal(c.segment, 1);
  assert.equal(c.source, "linkedin");
  assert.equal(c.ingestMethod, "human_export");
  assert.equal(c.profileUrl, "https://linkedin.com/in/jordan-avery");
  assert.equal(c.normalizedName, "jordan avery");
  assert.equal(c.signals["license_status"], 1);
  assert.equal(c.signals["tenure"], 0.5);
  assert.equal(c.signals["designations"], 0.6);
  assert.equal(c.signals["geography"], 1);
  assert.equal(c.signals["clean_record"], 1);
});

test("segment 2 capture maps facts and active seeker sets status", () => {
  const c = buildLinkedInCandidate({
    profileUrl: "linkedin.com/in/sam-seller",
    fullName: "Sam Seller",
    segment: 2,
    quotaRole: "partial",
    yearsSelling: 4,
    progression: true,
    adjacentLicense: false,
    activeSeeker: true,
  });

  assert.equal(c.status, "ACTIVE");
  assert.equal(c.signals["quota_role"], 0.5);
  assert.equal(c.signals["tenure"], 0.5);
  assert.equal(c.signals["progression"], 1);
  assert.equal(c.signals["adjacent_license"], 0);
  assert.equal(c.signals["active_seeker"], 1);
});

test("non-linkedin URLs are rejected", () => {
  assert.throws(
    () =>
      buildLinkedInCandidate({
        profileUrl: "https://example.com/in/someone",
        fullName: "Some One",
        segment: 1,
      }),
    /linkedin\.com/
  );
});

test("defaults: no facts means zeroed signals, passive status", () => {
  const c = buildLinkedInCandidate({
    profileUrl: "https://linkedin.com/in/blank",
    fullName: "Blank Profile",
    segment: 2,
  });
  assert.equal(c.status, "PASSIVE");
  assert.equal(c.signals["quota_role"], 0);
  assert.equal(c.signals["active_seeker"], 0);
});
