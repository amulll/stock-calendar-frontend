// 可被搜尋引擎跟隨的內部連結：首頁探索區、個股總覽頁與歷史表日期連結共用的純函式。
// 首頁日曆在 hydration 後才渲染且以 onClick 開啟個股，這裡提供伺服器端就能輸出的 <a href>。

import { addMonths, getCurrentTaipeiMonth, isMonthInWindow, monthSlug } from "./exDividendMonths.mjs";

// "2026-12-03" → "/ex-dividend/2026-12"；月份不在月份頁範圍內（過去 24 個月～未來 3 個月）時回傳 null
export function exDateMonthHref(exDate, now = new Date()) {
  const match = /^(\d{4})-(\d{2})/.exec(String(exDate || ""));
  if (!match) return null;
  const value = { year: Number(match[1]), month: Number(match[2]) };
  if (value.month < 1 || value.month > 12) return null;
  return isMonthInWindow(value, now) ? `/ex-dividend/${monthSlug(value)}` : null;
}

// 首頁月份入口：上月、本月、下月、下下月（皆在月份頁範圍內）
export function getHomeMonthLinks(now = new Date()) {
  const current = getCurrentTaipeiMonth(now);
  return [-1, 0, 1, 2]
    .map((delta) => addMonths(current, delta))
    .filter((value) => isMonthInWindow(value, now))
    .map((value) => ({
      href: `/ex-dividend/${monthSlug(value)}`,
      label: `${value.year}年${value.month}月`,
      isCurrent: value.year === current.year && value.month === current.month,
    }));
}

// 由首頁 SSR 已抓到的月股利資料挑出個股連結：每檔一次，尚未入帳者依發放日由近到遠排前，
// 已入帳者依發放日由近到遠排後，最多 limit 檔。
export function pickHomeStockLinks(dividends, today, limit = 48) {
  const byCode = new Map();
  for (const row of Array.isArray(dividends) ? dividends : []) {
    const code = row?.stock_code ? String(row.stock_code) : "";
    if (!code) continue;
    const payDate = row.pay_date ? String(row.pay_date).slice(0, 10) : "";
    const existing = byCode.get(code);
    const upcoming = Boolean(payDate) && payDate >= today;
    // 同一檔多筆時保留最接近 today 的尚未入帳事件
    if (
      !existing ||
      (upcoming && (!existing.upcoming || payDate < existing.payDate)) ||
      (!upcoming && !existing.upcoming && payDate > existing.payDate)
    ) {
      byCode.set(code, { code, name: row.stock_name || "", payDate, upcoming });
    }
  }
  return [...byCode.values()]
    .sort((a, b) => {
      if (a.upcoming !== b.upcoming) return a.upcoming ? -1 : 1;
      const byDate = a.upcoming ? a.payDate.localeCompare(b.payDate) : b.payDate.localeCompare(a.payDate);
      return byDate || a.code.localeCompare(b.code);
    })
    .slice(0, limit)
    .map(({ code, name, payDate }) => ({ code, name, payDate }));
}

const SITE_URL = "https://ugoodly.com";

// schema.org BreadcrumbList；首頁固定為第一層。items: [{ name, path }]，path 以 / 開頭
export function buildBreadcrumbJsonLd(items) {
  const trail = [{ name: "首頁", path: "/" }, ...(Array.isArray(items) ? items : [])];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path === "/" ? SITE_URL : `${SITE_URL}${item.path}`,
    })),
  };
}

export const STOCK_INDEX_GROUPS = [
  { key: "stock", label: "上市櫃股票" },
  { key: "etf", label: "ETF" },
  { key: "bond_etf", label: "債券 ETF" },
  { key: "other", label: "特別股與其他" },
];

// 依代號格式分類；後端 seo-index 沒有股票類型欄位，只能以代號判斷
export function classifyStockCode(code) {
  const value = String(code || "").toUpperCase();
  if (/^00\d{2,4}B$/.test(value)) return "bond_etf";
  if (/^00\d{2,4}[A-Z]?$/.test(value)) return "etf";
  if (/^[1-9]\d{3}$/.test(value)) return "stock";
  return "other";
}

// 上市櫃股票再依代號千位分段（1000–1999 …），其他類別不分段
export function groupStocksForIndex(stocks) {
  const groups = new Map(STOCK_INDEX_GROUPS.map((group) => [group.key, []]));
  const seen = new Set();
  for (const stock of Array.isArray(stocks) ? stocks : []) {
    const code = stock?.stock_code ? String(stock.stock_code) : "";
    if (!code || seen.has(code)) continue;
    seen.add(code);
    groups.get(classifyStockCode(code)).push({ code, name: stock.stock_name || "" });
  }
  return STOCK_INDEX_GROUPS.map((group) => {
    const items = groups.get(group.key).sort((a, b) => a.code.localeCompare(b.code));
    if (group.key !== "stock") {
      return { ...group, total: items.length, sections: items.length ? [{ label: null, items }] : [] };
    }
    const sections = new Map();
    for (const item of items) {
      const label = `${item.code[0]}000–${item.code[0]}999`;
      if (!sections.has(label)) sections.set(label, []);
      sections.get(label).push(item);
    }
    return {
      ...group,
      total: items.length,
      sections: [...sections.entries()].map(([label, sectionItems]) => ({ label, items: sectionItems })),
    };
  }).filter((group) => group.total > 0);
}
