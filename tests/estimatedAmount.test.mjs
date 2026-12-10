import test from "node:test";
import assert from "node:assert/strict";

import { dividendAmountLabel, estimateSuffix, isEstimatedAmount } from "../lib/dividendEvent.js";
import { buildStockSummary } from "../lib/stockSummary.mjs";

const ESTIMATED = { cash_dividend: 0.4, stock_dividend: 0, cash_dividend_status: "estimated" };
const CONFIRMED = { cash_dividend: 0.4, stock_dividend: 0, cash_dividend_status: null };

test("only positive cash amounts with estimated status count as estimates", () => {
  assert.equal(isEstimatedAmount(ESTIMATED), true);
  assert.equal(isEstimatedAmount(CONFIRMED), false);
  assert.equal(isEstimatedAmount({ cash_dividend: 0.4 }), false); // 舊快取沒有這個欄位
  assert.equal(isEstimatedAmount({ cash_dividend: 0, cash_dividend_status: "estimated" }), false);
  assert.equal(isEstimatedAmount(null), false);
});

test("amount labels mark estimates", () => {
  assert.equal(estimateSuffix(ESTIMATED), "（預估）");
  assert.equal(estimateSuffix(CONFIRMED), "");
  assert.equal(dividendAmountLabel(ESTIMATED), "0.4 元（預估）");
  assert.equal(dividendAmountLabel(CONFIRMED), "0.4 元");
});

test("stock summary sentence marks estimated cash amount", () => {
  const event = { ...ESTIMATED, ex_date: "2026-12-16", pay_date: "2027-01-13" };
  const text = buildStockSummary({
    stockName: "中信成長高股息",
    stockCode: "00934",
    event,
    isUpcoming: true,
    today: "2026-12-10",
  });
  assert.match(text, /現金股利 0\.4 元（預估）/);

  const confirmed = buildStockSummary({
    stockName: "中信成長高股息",
    stockCode: "00934",
    event: { ...event, cash_dividend_status: null },
    isUpcoming: true,
    today: "2026-12-10",
  });
  assert.doesNotMatch(confirmed, /預估）/);
});
