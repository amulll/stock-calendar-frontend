import test from "node:test";
import assert from "node:assert/strict";

import { SCREENER_CLIENT_FIELDS, packScreenerRows, unpackScreenerRows } from "../lib/screenerPayload.mjs";

const backendRow = {
  stock_code: "2330",
  stock_name: "台積電",
  market_type: "TWSE",
  daily_price: 2180,
  price_updated_at: "2026-11-27",
  annual_cash: 19.5,
  annual_yield: 0.89,
  annual_yield_status: "ok",
  annual_yield_calculated_events: 3,
  annual_yield_total_events: 3,
  next_pay_date: "2027-01-07",
  fill_rate: 100,
  avg_fill_days: 5.7,
  evaluated_fill_events: 32,
  successful_fill_events: 32,
  failed_fill_events: 0,
  unresolved_fill_events: 1,
  consecutive_years: 20,
  frequency: "季配",
  frequency_basis_year: 2026,
  total_ex_events: 33,
  has_upcoming_ex: true,
  data_maintained_at: "2026-11-27T22:01:27.624003Z",
};

test("round-trips every field the client reads and drops the rest", () => {
  const packed = packScreenerRows([backendRow, { ...backendRow, stock_code: "0056", price_updated_at: "2026-11-26", data_maintained_at: "2026-11-28T01:00:00Z" }]);
  assert.deepEqual(packed.fields, SCREENER_CLIENT_FIELDS);
  assert.equal(packed.rows[0].length, SCREENER_CLIENT_FIELDS.length);
  assert.equal(packed.priceUpdatedAt, "2026-11-27");
  assert.equal(packed.dividendMaintainedAt, "2026-11-28T01:00:00Z");

  const [row] = unpackScreenerRows(packed);
  for (const field of SCREENER_CLIENT_FIELDS) assert.deepEqual(row[field], backendRow[field], field);
  for (const dropped of ["annual_cash", "avg_fill_days", "frequency_basis_year", "price_updated_at", "data_maintained_at"]) {
    assert.equal(dropped in row, false, dropped);
  }
});

test("missing fields become null and empty input is safe", () => {
  const [row] = unpackScreenerRows(packScreenerRows([{ stock_code: "9999" }]));
  assert.equal(row.stock_code, "9999");
  assert.equal(row.annual_yield, null);
  assert.deepEqual(unpackScreenerRows(packScreenerRows(null)), []);
  assert.deepEqual(unpackScreenerRows(undefined), []);
  assert.equal(packScreenerRows([]).priceUpdatedAt, "");
});

test("packed payload is much smaller than the raw rows", () => {
  const rows = Array.from({ length: 1900 }, (_, index) => ({ ...backendRow, stock_code: String(1000 + index) }));
  const raw = JSON.stringify(rows).length;
  const packed = JSON.stringify(packScreenerRows(rows)).length;
  assert.ok(packed < raw * 0.5, `packed ${packed} vs raw ${raw}`);
});
