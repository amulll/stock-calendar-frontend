import assert from "node:assert/strict";
import test from "node:test";

import {
  currentShareCash,
  getEventYield,
  isReferencePriceUnverified,
  sumCashByShareBasis,
} from "../lib/yieldMetrics.mjs";

test("event yield keeps a pre-split dividend paired with its event price", () => {
  const value = getEventYield({ cash_dividend: 25.5, stock_price: 677 });

  assert.equal(value.toFixed(2), "3.77");
});

test("event yield does not fall back to an unrelated latest price", () => {
  assert.equal(getEventYield({ cash_dividend: 25.5, stock_price: null }), null);
});

test("event yield is withheld when the reference price is not verified", () => {
  // 0050 2025-01-17：舊資料存的是拆股回溯價 49.51，不可算出 5.45%
  const legacy = { cash_dividend: 2.7, stock_price: 49.51, reference_price_status: "review_required" };
  assert.equal(getEventYield(legacy), null);
  assert.equal(isReferencePriceUnverified(legacy), true);
  const verified = { cash_dividend: 2.7, stock_price: 198.05, reference_price_status: "verified" };
  assert.equal(getEventYield(verified).toFixed(2), "1.36");
  const postSplit = { cash_dividend: 0.36, stock_price: 51.45, reference_price_status: "verified" };
  assert.equal(getEventYield(postSplit).toFixed(2), "0.70");
});

test("2327 uses the unadjusted pre-ex close", () => {
  const value = getEventYield({ cash_dividend: 19.995, stock_price: 487, reference_price_status: "verified" });
  assert.equal(value.toFixed(2), "4.11");
});

test("annual cash converts each event to current units before summing", () => {
  const result = sumCashByShareBasis([
    { cash_dividend: 2.7, adjusted_cash_dividend: 0.675, share_basis_factor: 4 },
    { cash_dividend: 0.36, adjusted_cash_dividend: 0.36, share_basis_factor: 1 },
  ]);
  assert.equal(result.total.toFixed(3), "1.035");
  assert.equal(result.basis, "current_shares");
  assert.equal(result.converted, true);
});

test("annual cash falls back to announced values when a conversion is unknown", () => {
  const result = sumCashByShareBasis([
    { cash_dividend: 3, adjusted_cash_dividend: null, share_basis_status: "unverified_before_coverage" },
    { cash_dividend: 2, adjusted_cash_dividend: 2, share_basis_factor: 1 },
  ]);
  assert.equal(result.total, 5);
  assert.equal(result.basis, "announced");
});

test("5904 history keeps 25.50 while holdings use 2.55", () => {
  const item = { cash_dividend: 25.5, stock_price: 677, adjusted_cash_dividend: 2.55, share_basis_factor: 10, reference_price_status: "verified" };
  assert.equal(getEventYield(item).toFixed(2), "3.77");
  assert.equal(currentShareCash(item), 2.55);
  assert.equal(currentShareCash({ cash_dividend: 1.2 }), 1.2);
});
