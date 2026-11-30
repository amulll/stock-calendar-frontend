import test from "node:test";
import assert from "node:assert/strict";

import {
  buildUpcomingSummary,
  groupPaySoon,
  groupUpcoming,
  relativeDayLabel,
  shortDateWithWeekday,
  summarizeUpcoming,
  upcomingMonthLinks,
} from "../lib/upcomingDividends.mjs";

const TODAY = "2026-11-30"; // 週一

const rows = [
  { stock_code: "2330", stock_name: "台積電", ex_date: "2026-12-10", cash_dividend: 7, last_buy_date: "2026-12-09", last_buy_date_status: "official_twse" },
  { stock_code: "00959B", stock_name: "大華投等美債15Y+", ex_date: "2026-12-03", cash_dividend: 0.048, last_buy_date: "2026-12-02", last_buy_date_status: "official_twse" },
  { stock_code: "00984B", stock_name: "大華優利美A債15", ex_date: "2026-12-03", cash_dividend: 0.081, last_buy_date: "2026-12-02", last_buy_date_status: "official_twse" },
  { stock_code: "1101", stock_name: "台泥", ex_date: "2026-11-30", cash_dividend: 1, last_buy_date: "2026-11-27", last_buy_date_status: "official_twse" },
  { stock_code: "9999", stock_name: "已過", ex_date: "2026-11-27", cash_dividend: 1 },
];

test("date labels", () => {
  assert.equal(shortDateWithWeekday("2026-12-01"), "12/1（週二）");
  assert.equal(relativeDayLabel("2026-11-30", TODAY), "今天");
  assert.equal(relativeDayLabel("2026-12-01", TODAY), "明天");
  assert.equal(relativeDayLabel("2026-12-03", TODAY), "12月3日（週四）");
  // 跨月、跨年
  assert.equal(relativeDayLabel("2027-01-01", "2026-12-31"), "明天");
});

test("groups upcoming events by ex-date, drops past ones, carries last buy date", () => {
  const groups = groupUpcoming(rows, TODAY);
  assert.deepEqual(groups.map((group) => group.date), ["2026-11-30", "2026-12-03", "2026-12-10"]);
  assert.equal(groups[0].isToday, true);
  assert.deepEqual(groups[1].items.map((row) => row.stock_code), ["00959B", "00984B"]);
  assert.deepEqual(groups[1].lastBuy, { date: "2026-12-02", official: true });
  assert.equal(groupUpcoming([{ ex_date: "2026-12-05", cash_dividend: 1 }], TODAY)[0].lastBuy, null);
});

test("summary counts the next 7 days and skips today for the next actionable date", () => {
  const summary = summarizeUpcoming(groupUpcoming(rows, TODAY), TODAY);
  assert.equal(summary.total, 4);
  assert.equal(summary.weekCount, 3);
  assert.equal(summary.todayCount, 1);
  assert.equal(summary.nextGroup.date, "2026-12-03");
  assert.equal(
    buildUpcomingSummary(summary, TODAY),
    "今天起 30 天內共 4 檔台股除權息，未來 7 天有 3 檔。今天有 1 檔除息，今天才買進已無法參與。最近一個除息日是12/3（週四），共 2 檔，最後買進日 12/2（週三）。"
  );
  assert.equal(buildUpcomingSummary(summarizeUpcoming([], TODAY), TODAY), null);
});

test("summary says 明天 and marks estimated last buy dates", () => {
  const groups = groupUpcoming(
    [{ stock_code: "2330", ex_date: "2026-12-01", cash_dividend: 7, last_buy_date: "2026-11-30", last_buy_date_status: "weekend_fallback" }],
    TODAY
  );
  assert.equal(
    buildUpcomingSummary(summarizeUpcoming(groups, TODAY), TODAY),
    "今天起 30 天內共 1 檔台股除權息，未來 7 天有 1 檔。最近一個除息日是明天 12/1（週二），共 1 檔，最後買進日 11/30（週一）（預估）。"
  );
});

test("pay-soon groups cash payouts within the window", () => {
  const pay = groupPaySoon(
    [
      { stock_code: "0056", pay_date: "2026-12-11", cash_dividend: 1 },
      { stock_code: "00878", pay_date: "2026-12-11", cash_dividend: 1.25 },
      { stock_code: "2330", pay_date: "2027-01-07", cash_dividend: 7 },
      { stock_code: "STK", pay_date: "2026-12-02", cash_dividend: 0, stock_dividend: 1 },
      { stock_code: "OLD", pay_date: "2026-11-20", cash_dividend: 1 },
    ],
    TODAY
  );
  assert.deepEqual(pay.map((group) => [group.date, group.items.map((row) => row.stock_code)]), [
    ["2026-12-11", ["0056", "00878"]],
  ]);
});

test("month links cover the current and next Taipei month", () => {
  assert.deepEqual(
    upcomingMonthLinks(new Date("2026-12-31T16:30:00Z")).map((link) => link.href),
    ["/ex-dividend/2027-01", "/ex-dividend/2027-02"]
  );
});
