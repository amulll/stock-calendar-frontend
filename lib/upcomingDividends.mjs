// 「近期除權息」頁 (/ex-dividend/upcoming) 的純函式：依除息日分組、每組的最後買進日、頁首摘要。
// 資料來源是後端 /api/dividends/upcoming 的 ex_soon（今天起 N 天，含今天，已附 last_buy_date）。

import { addMonths, describeDate, getCurrentTaipeiMonth, groupByExDate, monthSlug } from "./exDividendMonths.mjs";

export const UPCOMING_DAYS = 30;
export const PAY_SOON_DAYS = 14;

function addDays(isoDate, days) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, day + days));
  return value.toISOString().slice(0, 10);
}

// "2026-12-01" → "12/1（週二）"
export function shortDateWithWeekday(isoDate) {
  if (!isoDate) return "";
  const { month, day, weekday } = describeDate(isoDate);
  return `${month}/${day}（週${weekday}）`;
}

// 今天 / 明天 / 12月3日（週四）
export function relativeDayLabel(isoDate, today) {
  if (isoDate === today) return "今天";
  if (isoDate === addDays(today, 1)) return "明天";
  const { month, day, weekday } = describeDate(isoDate);
  return `${month}月${day}日（週${weekday}）`;
}

// 同一除息日的最後買進日相同；任一列標示官方日曆即視為官方
function groupLastBuy(items) {
  const withDate = items.filter((row) => row?.last_buy_date);
  if (withDate.length === 0) return null;
  return {
    date: String(withDate[0].last_buy_date).slice(0, 10),
    official: withDate.some((row) => row.last_buy_date_status === "official_twse"),
  };
}

export function groupUpcoming(rows, today) {
  return groupByExDate((Array.isArray(rows) ? rows : []).filter((row) => row?.ex_date && String(row.ex_date).slice(0, 10) >= today))
    .map((group) => ({
      ...group,
      isToday: group.date === today,
      lastBuy: groupLastBuy(group.items),
    }));
}

export function summarizeUpcoming(groups, today) {
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);
  const weekEnd = addDays(today, 6);
  const weekCount = groups
    .filter((group) => group.date <= weekEnd)
    .reduce((sum, group) => sum + group.items.length, 0);
  const todayGroup = groups.find((group) => group.isToday) || null;
  // 「最近一個還來得及參與」的除息日：今天除息已來不及，所以從明天以後找
  const nextGroup = groups.find((group) => !group.isToday) || null;
  return { total, weekCount, todayCount: todayGroup ? todayGroup.items.length : 0, nextGroup };
}

function lastBuyText(lastBuy) {
  if (!lastBuy) return "";
  return `，最後買進日 ${shortDateWithWeekday(lastBuy.date)}${lastBuy.official ? "" : "（預估）"}`;
}

// 頁首與 meta description 共用的一段話；沒有資料回傳 null
export function buildUpcomingSummary(summary, today, days = UPCOMING_DAYS) {
  if (!summary || summary.total === 0) return null;
  const parts = [`今天起 ${days} 天內共 ${summary.total} 檔台股除權息，未來 7 天有 ${summary.weekCount} 檔。`];
  if (summary.todayCount > 0) {
    parts.push(`今天有 ${summary.todayCount} 檔除息，今天才買進已無法參與。`);
  }
  if (summary.nextGroup) {
    const { date, items, lastBuy } = summary.nextGroup;
    const prefix = relativeDayLabel(date, today) === "明天" ? "明天 " : "";
    parts.push(
      `最近一個除息日是${prefix}${shortDateWithWeekday(date)}，共 ${items.length} 檔${lastBuyText(lastBuy)}。`
    );
  }
  return parts.join("");
}

// 近期入帳：pay_soon 依發放日分組，只取今天起 PAY_SOON_DAYS 天內
export function groupPaySoon(rows, today, days = PAY_SOON_DAYS) {
  const end = addDays(today, days - 1);
  const groups = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const payDate = row?.pay_date ? String(row.pay_date).slice(0, 10) : "";
    if (!payDate || payDate < today || payDate > end || !(Number(row.cash_dividend) > 0)) continue;
    if (!groups.has(payDate)) groups.set(payDate, []);
    groups.get(payDate).push(row);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, items]) => ({
      date,
      items: [...items].sort((a, b) => String(a.stock_code).localeCompare(String(b.stock_code))),
    }));
}

// 本月與下月的月份頁連結
export function upcomingMonthLinks(now = new Date()) {
  const current = getCurrentTaipeiMonth(now);
  return [current, addMonths(current, 1)].map((value) => ({
    href: `/ex-dividend/${monthSlug(value)}`,
    label: `${value.year}年${value.month}月除權息`,
  }));
}

// 投信已公告「預估」配息金額、且尚未除息的場次（ETF 除息前約兩週公告預估值，實際金額公告後後端改回確定金額）。
// 依除息日、代號排序；除息日當天也列入（當天仍在除息日，只是已買不到）。
export function pickEstimatedUpcoming(rows, today) {
  return (Array.isArray(rows) ? rows : [])
    .filter(
      (row) =>
        row?.cash_dividend_status === "estimated" &&
        Number(row.cash_dividend || 0) > 0 &&
        row.ex_date &&
        String(row.ex_date).slice(0, 10) >= today
    )
    .sort(
      (a, b) =>
        String(a.ex_date).localeCompare(String(b.ex_date)) ||
        String(a.stock_code).localeCompare(String(b.stock_code))
    );
}
