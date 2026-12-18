import test from "node:test";
import assert from "node:assert/strict";
import { minor, dateOnly, monthKey, fingerprint } from "../src/utils.js";

test("minor-unit conversion stays integer and safe",()=>{
  assert.equal(minor.toMinor("123.45"),12345);
  assert.equal(minor.toMinor("0"),null);
  assert.equal(minor.toMinor("0.001"),null);
  assert.equal(minor.toMajor(12345),123.45);
});

test("date-only parser rejects impossible dates",()=>{
  assert.equal(dateOnly("2024-02-29"),"2024-02-29");
  assert.equal(dateOnly("2023-02-29"),null);
  assert.equal(dateOnly("2026-13-01"),null);
  assert.equal(monthKey("2026-11"),"2026-11");
  assert.equal(monthKey("2026-1"),null);
  assert.equal(monthKey("2026-13"),null);
});

test("CSV-style fingerprint is deterministic",()=>{
  const row={date:"2026-11-01",type:"expense",amountMinor:10000,categoryId:"abc",description:"BigBasket"};
  assert.equal(fingerprint(row),fingerprint({...row}));
});
