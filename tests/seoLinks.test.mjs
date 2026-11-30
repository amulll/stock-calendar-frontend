import test from "node:test";
import assert from "node:assert/strict";

import {
  buildBreadcrumbJsonLd,
  classifyStockCode,
  exDateMonthHref,
  getHomeMonthLinks,
  groupStocksForIndex,
  pickHomeStockLinks,
} from "../lib/seoLinks.mjs";

// 台北時間 2026-11-30
const NOW = new Date("2026-11-30T04:00:00Z");

test("breadcrumb JSON-LD starts at the homepage with absolute URLs and positions", () => {
  const ld = buildBreadcrumbJsonLd([
    { name: "除權息月曆", path: "/ex-dividend" },
    { name: "2026年12月除權息", path: "/ex-dividend/2026-12" },
  ]);
  assert.equal(ld["@type"], "BreadcrumbList");
  assert.deepEqual(
    ld.itemListElement.map((item) => [item.position, item.name, item.item]),
    [
      [1, "首頁", "https://ugoodly.com"],
      [2, "除權息月曆", "https://ugoodly.com/ex-dividend"],
      [3, "2026年12月除權息", "https://ugoodly.com/ex-dividend/2026-12"],
    ]
  );
  assert.equal(buildBreadcrumbJsonLd().itemListElement.length, 1);
});

test("links ex-dates inside the month window to their month page", () => {
  assert.equal(exDateMonthHref("2026-12-03", NOW), "/ex-dividend/2026-12");
  assert.equal(exDateMonthHref("2024-11-15", NOW), "/ex-dividend/2024-11");
  assert.equal(exDateMonthHref("2027-02-01", NOW), "/ex-dividend/2027-02");
});

test("returns null for ex-dates outside the window or malformed", () => {
  assert.equal(exDateMonthHref("2024-10-31", NOW), null);
  assert.equal(exDateMonthHref("2027-03-01", NOW), null);
  assert.equal(exDateMonthHref("2016-08-16", NOW), null);
  assert.equal(exDateMonthHref("", NOW), null);
  assert.equal(exDateMonthHref(null, NOW), null);
  assert.equal(exDateMonthHref("2026-13-01", NOW), null);
});

test("home month links cover previous, current and next two months", () => {
  const links = getHomeMonthLinks(NOW);
  assert.deepEqual(
    links.map((link) => link.href),
    ["/ex-dividend/2026-10", "/ex-dividend/2026-11", "/ex-dividend/2026-12", "/ex-dividend/2027-01"]
  );
  assert.deepEqual(links.map((link) => link.isCurrent), [false, true, false, false]);
  assert.equal(links[1].label, "2026年11月");
});

test("home month links use Taipei time across the year boundary", () => {
  const links = getHomeMonthLinks(new Date("2026-12-31T16:30:00Z"));
  assert.equal(links.find((link) => link.isCurrent).href, "/ex-dividend/2027-01");
});

test("home stock links dedupe, put upcoming pay dates first, and cap the list", () => {
  const rows = [
    { stock_code: "2330", stock_name: "台積電", pay_date: "2026-11-10" },
    { stock_code: "0056", stock_name: "元大高股息", pay_date: "2026-11-20" },
    { stock_code: "2330", stock_name: "台積電", pay_date: "2026-12-10" },
    { stock_code: "00878", stock_name: "國泰永續高股息", pay_date: "2026-12-05" },
    { stock_code: "1101", stock_name: "台泥", pay_date: "2026-11-25" },
    { stock_code: "", stock_name: "無代號", pay_date: "2026-12-01" },
    { stock_code: "9999", stock_name: "未定", pay_date: null },
  ];
  const links = pickHomeStockLinks(rows, "2026-11-30");
  assert.deepEqual(
    links.map((link) => link.code),
    ["00878", "2330", "1101", "0056", "9999"]
  );
  assert.equal(links[1].payDate, "2026-12-10");
  assert.equal(pickHomeStockLinks(rows, "2026-11-30", 2).length, 2);
  assert.deepEqual(pickHomeStockLinks(undefined, "2026-11-30"), []);
});

test("classifies stock codes by format", () => {
  assert.equal(classifyStockCode("2330"), "stock");
  assert.equal(classifyStockCode("0056"), "etf");
  assert.equal(classifyStockCode("00878"), "etf");
  assert.equal(classifyStockCode("00400A"), "etf");
  assert.equal(classifyStockCode("00687B"), "bond_etf");
  assert.equal(classifyStockCode("2887Z1"), "other");
  assert.equal(classifyStockCode("2883B"), "other");
  assert.equal(classifyStockCode("910322"), "other");
});

test("groups the stock index by type and code range, sorted and deduped", () => {
  const groups = groupStocksForIndex([
    { stock_code: "2330", stock_name: "台積電" },
    { stock_code: "1101", stock_name: "台泥" },
    { stock_code: "2317", stock_name: "鴻海" },
    { stock_code: "2330", stock_name: "台積電" },
    { stock_code: "0056", stock_name: "元大高股息" },
    { stock_code: "00687B", stock_name: "國泰20年美債" },
  ]);
  assert.deepEqual(groups.map((group) => group.key), ["stock", "etf", "bond_etf"]);
  const stock = groups[0];
  assert.equal(stock.total, 3);
  assert.deepEqual(stock.sections.map((section) => section.label), ["1000–1999", "2000–2999"]);
  assert.deepEqual(stock.sections[1].items.map((item) => item.code), ["2317", "2330"]);
  assert.equal(groups[1].sections[0].label, null);
  assert.deepEqual(groupStocksForIndex(null), []);
});
