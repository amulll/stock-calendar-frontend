import test from "node:test";
import assert from "node:assert/strict";

import {
  DATASET_DESCRIPTION_MIN_LENGTH,
  buildDatasetDescription,
  buildStockMetaDescription,
  buildStockSummary,
  formatDividendAmount,
  formatSlashDate,
  pickHeadlineEvent,
} from "../lib/stockSummary.mjs";

const TODAY = "2026-11-30";

test("formats dividend amounts without float noise", () => {
  assert.equal(formatDividendAmount(7.000001), "7");
  assert.equal(formatDividendAmount(1.72), "1.72");
  assert.equal(formatDividendAmount(0.866), "0.866");
  assert.equal(formatDividendAmount(0.0485), "0.0485");
  assert.equal(formatDividendAmount("abc"), "0");
  assert.equal(formatSlashDate("2026-01-07"), "2026/1/7");
  assert.equal(formatSlashDate(null), "");
});

test("headline prefers the nearest upcoming cash event, else the latest past one", () => {
  const history = [
    { ex_date: "2026-06-11", pay_date: "2026-07-09", cash_dividend: 6 },
    { ex_date: "2026-12-10", pay_date: "2027-01-07", cash_dividend: 7 },
    { ex_date: "2027-03-17", pay_date: null, cash_dividend: 7.5 },
    { ex_date: "2026-08-01", stock_dividend: 1, cash_dividend: 0 },
  ];
  const upcoming = pickHeadlineEvent(history, TODAY);
  assert.equal(upcoming.isUpcoming, true);
  assert.equal(upcoming.event.ex_date, "2026-12-10");

  const past = pickHeadlineEvent(history.slice(0, 1), TODAY);
  assert.equal(past.isUpcoming, false);
  assert.equal(past.event.ex_date, "2026-06-11");

  // 從未配過現金才看配股
  const stockOnly = pickHeadlineEvent([{ ex_date: "2025-08-01", stock_dividend: 1 }], TODAY);
  assert.equal(stockOnly.event.ex_date, "2025-08-01");
  assert.deepEqual(pickHeadlineEvent([], TODAY), { event: null, isUpcoming: false });
  // 沒有任何 ex_date 時仍取第一筆（與原頁面行為一致）
  const undated = pickHeadlineEvent([{ ex_date: null, cash_dividend: 2 }], TODAY);
  assert.equal(undated.event.cash_dividend, 2);
  assert.equal(undated.isUpcoming, false);
});

test("upcoming summary leads with amount, ex-date, last buy date and pay date", () => {
  const event = {
    ex_date: "2026-12-10",
    pay_date: "2027-01-07",
    cash_dividend: 7.000001,
    last_buy_date: "2026-12-09",
    last_buy_date_status: "official_twse",
  };
  assert.equal(
    buildStockSummary({ stockName: "台積電", stockCode: "2330", event, isUpcoming: true, today: TODAY }),
    "台積電 (2330) 最新一期現金股利 7 元，除息日 2026/12/10（最後買進日 12/9），發放日 2027/1/7。"
  );
  assert.equal(
    buildStockSummary({
      stockName: "台積電",
      stockCode: "2330",
      event: { ...event, pay_date: null, last_buy_date_status: "weekend_fallback" },
      isUpcoming: true,
      today: TODAY,
    }),
    "台積電 (2330) 最新一期現金股利 7 元，除息日 2026/12/10（最後買進日 12/9，預估），發放日尚未公布。"
  );
});

test("past summary says whether the payout has been paid and labels ex-rights events", () => {
  assert.equal(
    buildStockSummary({
      stockName: "元大高股息",
      stockCode: "0056",
      event: { ex_date: "2026-10-22", pay_date: "2026-11-11", cash_dividend: 1.72 },
      isUpcoming: false,
      today: TODAY,
    }),
    "元大高股息 (0056) 最近一期現金股利 1.72 元，除息日 2026/10/22，已於 2026/11/11 發放。"
  );
  assert.equal(
    buildStockSummary({
      stockName: "測試",
      stockCode: "9999",
      event: { ex_date: "2026-11-20", pay_date: "2026-12-20", cash_dividend: 1, stock_dividend: 0.5 },
      isUpcoming: false,
      today: TODAY,
    }),
    "測試 (9999) 最近一期現金股利 1 元、股票股利 0.5 元，除權息日 2026/11/20，將於 2026/12/20 發放。"
  );
  assert.equal(
    buildStockSummary({ stockName: "X", stockCode: "1", event: { ex_date: "2026-01-01" }, isUpcoming: false, today: TODAY }),
    null
  );
});

test("dataset description states coverage and always meets Google's 50-character minimum", () => {
  const text = buildDatasetDescription({
    stockName: "主動復華金融債息",
    stockCode: "00986D",
    history: [{ ex_date: "2026-10-16" }, { ex_date: "2026-07-16" }],
  });
  assert.equal(
    text,
    "收錄 主動復華金融債息 (00986D) 2026/7/16 至 2026/10/16 共 2 次除權息事件的除權息日、現金股利、股票股利、發放日、事件參考價、殖利率與填息天數，資料參考臺灣證券交易所、證券櫃檯買賣中心與公開資訊觀測站。"
  );
  for (const [stockName, stockCode, history] of [
    ["A", "1", []],
    ["凱基A級公司債", "00950B", [{ ex_date: "2026-11-18" }]],
    ["群益道瓊美國地產", "00714", null],
  ]) {
    assert.ok(
      buildDatasetDescription({ stockName, stockCode, history }).length >= DATASET_DESCRIPTION_MIN_LENGTH,
      stockCode
    );
  }
});

test("meta description uses page data and falls back to generic text", () => {
  const description = buildStockMetaDescription({
    stockName: "元大高股息",
    stockCode: "0056",
    history: [{ ex_date: "2026-10-22", pay_date: "2026-11-11", cash_dividend: 1.72 }],
    today: TODAY,
  });
  assert.equal(
    description,
    "元大高股息 (0056) 最近一期現金股利 1.72 元，除息日 2026/10/22，已於 2026/11/11 發放。查詢歷年配息、殖利率與填息紀錄。"
  );
  assert.match(
    buildStockMetaDescription({ stockName: "新股", stockCode: "7777", history: [], today: TODAY }),
    /^查詢 新股 \(7777\) 現金股利發放日/
  );
});
