import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCsv } from "../src/lib/utils";

test("parses header + rows into records", () => {
  const rows = parseCsv("a,b,c\n1,2,3\n4,5,6\n");
  assert.deepEqual(rows, [
    { a: "1", b: "2", c: "3" },
    { a: "4", b: "5", c: "6" },
  ]);
});

test("handles quoted fields containing commas and escaped quotes", () => {
  const rows = parseCsv('name,employer\n"Smith, Jane","Acme ""West"" LLC"\n');
  assert.deepEqual(rows, [{ name: "Smith, Jane", employer: 'Acme "West" LLC' }]);
});

test("handles CRLF line endings and skips blank lines", () => {
  const rows = parseCsv("a,b\r\n1,2\r\n\r\n3,4\r\n");
  assert.deepEqual(rows, [
    { a: "1", b: "2" },
    { a: "3", b: "4" },
  ]);
});

test("missing trailing fields become empty strings", () => {
  const rows = parseCsv("a,b,c\n1,2\n");
  assert.deepEqual(rows, [{ a: "1", b: "2", c: "" }]);
});

test("empty input returns no rows", () => {
  assert.deepEqual(parseCsv(""), []);
});
