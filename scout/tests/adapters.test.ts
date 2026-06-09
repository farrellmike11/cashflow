import assert from "node:assert/strict";
import { test } from "node:test";
import { flDbprAdapter } from "../src/lib/sources/fl-dbpr";
import { flDfsAdapter } from "../src/lib/sources/fl-dfs";

const DFS_CSV = `name,npn,license_number,license_class,license_status,original_issue_date,city,state,designations,disciplinary_actions,current_employer,current_title
Jane Vetter,8400001,W000001,2-15 Life & Health,Active,2000-01-15,Tampa,FL,CFP;CLU,0,Acme Financial,Financial Advisor
Bob Lapsed,8400002,W000002,2-15 Life & Health,Inactive,2025-12-01,Ocala,FL,,1,,Former Agent
`;

test("fl-dfs adapter normalizes rows for segment 1", () => {
  const rows = flDfsAdapter.parse(DFS_CSV);
  assert.equal(rows.length, 2);

  const jane = rows[0]!;
  assert.equal(jane.segment, 1);
  assert.equal(jane.source, "fl-dfs");
  assert.equal(jane.npn, "8400001");
  assert.deepEqual(jane.flLicenseNumbers, ["W000001"]);
  assert.equal(jane.ingestMethod, "bulk_download");
  assert.ok(jane.profileUrl?.includes("W000001"));

  // Veteran, credentialed, metro, clean → strong signals.
  assert.equal(jane.signals["license_status"], 1);
  assert.equal(jane.signals["tenure"], 1); // capped at 10y
  assert.equal(jane.signals["designations"], 1);
  assert.equal(jane.signals["geography"], 1);
  assert.equal(jane.signals["clean_record"], 1);

  const bob = rows[1]!;
  assert.equal(bob.signals["license_status"], 0); // inactive
  assert.equal(bob.signals["geography"], 0.5); // FL non-metro
  assert.equal(bob.signals["clean_record"], 0.3); // one action
});

const DBPR_CSV = `name,license_number,license_type,license_status,original_license_date,city,state,brokerage,prior_license_type,active_seeker
Rita Riser,SL900001,Broker,Active,2010-03-01,Tampa,FL,Coldwell Banker,Sales Associate,yes
Sam Steady,SL900002,Sales Associate,Active,2024-01-01,Orlando,FL,RE/MAX,,no
`;

test("fl-dbpr adapter normalizes rows for segment 2", () => {
  const rows = flDbprAdapter.parse(DBPR_CSV);
  assert.equal(rows.length, 2);

  const rita = rows[0]!;
  assert.equal(rita.segment, 2);
  assert.equal(rita.source, "fl-dbpr");
  assert.equal(rita.status, "ACTIVE"); // active seeker flag
  assert.equal(rita.signals["quota_role"], 1); // active broker
  assert.equal(rita.signals["progression"], 1); // SA → broker
  assert.equal(rita.signals["adjacent_license"], 1);
  assert.equal(rita.signals["active_seeker"], 1);
  assert.equal(rita.signals["tenure"], 1); // capped at 8y

  const sam = rows[1]!;
  assert.equal(sam.status, "PASSIVE");
  assert.equal(sam.signals["quota_role"], 0.7); // active sales associate
  assert.equal(sam.signals["progression"], 0); // new, no upgrade
  assert.equal(sam.signals["active_seeker"], 0);
});

test("all adapter signals stay within 0..1", () => {
  const all = [
    ...flDfsAdapter.parse(DFS_CSV),
    ...flDbprAdapter.parse(DBPR_CSV),
  ];
  for (const c of all) {
    for (const [key, v] of Object.entries(c.signals)) {
      assert.ok(v >= 0 && v <= 1, `${c.fullName} ${key}=${v} out of range`);
    }
  }
});
