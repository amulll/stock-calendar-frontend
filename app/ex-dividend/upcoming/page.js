import Link from "next/link";
import { cache } from "react";
import { ArrowLeft, CalendarDays, ListFilter } from "lucide-react";

import BreadcrumbJsonLd from "../../../components/BreadcrumbJsonLd";
import EstimateTag from "../../../components/EstimateTag";
import EstimatedEtfSection, { ESTIMATED_SECTION_ID } from "../../../components/EstimatedEtfSection";
import { getServerBackendUrl } from "../../../lib/backend";
import { EVENT_TYPE_LABELS, YIELD_REVIEW_THRESHOLD, describeDate, getEventType } from "../../../lib/exDividendMonths.mjs";
import { getTaipeiDate } from "../../../lib/stockMetadata.mjs";
import {
  PAY_SOON_DAYS,
  UPCOMING_DAYS,
  buildUpcomingSummary,
  groupPaySoon,
  groupUpcoming,
  pickEstimatedUpcoming,
  relativeDayLabel,
  shortDateWithWeekday,
  summarizeUpcoming,
  upcomingMonthLinks,
} from "../../../lib/upcomingDividends.mjs";
import { getEventYield } from "../../../lib/yieldMetrics.mjs";
import { estimateSuffix } from "../../../lib/dividendEvent";

// ISR 每 10 分鐘重新產生：「今天／明天」跨午夜後最多晚 10 分鐘更新。
// 不用 force-dynamic：那會讓頁面內所有 fetch 變成 no-store，每個請求（含爬蟲）都打後端。
// build 時若後端失敗，會先輸出 noindex 的「暫時無法載入」，最多 10 分鐘後重新產生。
export const revalidate = 600;

const PAGE_URL = "https://ugoodly.com/ex-dividend/upcoming";
const amountFormatter = new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 4 });

const getUpcoming = cache(async () => {
  try {
    const response = await fetch(`${getServerBackendUrl()}/api/dividends/upcoming?days=${UPCOMING_DAYS}`, {
      headers: { "X-Service-Token": process.env.SERVICE_TOKEN },
      next: { revalidate: 600 },
    });
    if (!response.ok) throw new Error(`Upcoming API returned ${response.status}`);
    const data = await response.json();
    return data && Array.isArray(data.ex_soon) ? data : null;
  } catch (error) {
    console.error("[Upcoming] fetch failed:", error);
    return null;
  }
});

async function loadPage() {
  const today = getTaipeiDate();
  const data = await getUpcoming();
  const groups = data ? groupUpcoming(data.ex_soon, today) : [];
  const summary = summarizeUpcoming(groups, today);
  return { today, data, groups, summary, summaryText: buildUpcomingSummary(summary, today) };
}

export async function generateMetadata() {
  const { data, summaryText } = await loadPage();
  const title = "近期除權息股票一覽｜今日、本週除息與最後買進日 - uGoodly";
  const description =
    summaryText ||
    "依除息日整理今天起 30 天內的台股除權息，列出每檔的最後買進日、現金股利、股票股利、發放日與事件參考殖利率。";
  return {
    title,
    description,
    alternates: { canonical: PAGE_URL },
    // 後端失敗或剛好沒有資料時不送索引，避免空頁被當成低品質內容
    robots: data && summaryText ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title, description, url: PAGE_URL, type: "website" },
  };
}

function amountLabel(value) {
  const amount = Number(value || 0);
  return amount > 0 ? `${amountFormatter.format(amount)} 元` : "—";
}

function yieldLabel(row) {
  const value = getEventYield(row);
  if (value == null) return "—";
  if (value > YIELD_REVIEW_THRESHOLD) return "待複核";
  return `${value.toFixed(2)}%`;
}

function payDateLabel(isoDate, todayYear) {
  if (!isoDate) return "未公告";
  const { year, month, day } = describeDate(isoDate);
  return year === todayYear ? `${month}/${day}` : `${year}/${month}/${day}`;
}

// 今天 11/30（週一）／明天 12/1（週二）／12月3日（週四）
function groupTitle(isoDate, today) {
  const relative = relativeDayLabel(isoDate, today);
  return relative === "今天" || relative === "明天" ? `${relative} ${shortDateWithWeekday(isoDate)}` : relative;
}

const linkChip =
  "inline-flex min-h-11 items-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400";

// 同 linkChip，只換邊框與文字色（不疊加 class，避免 Tailwind 同屬性衝突）
const estimateChip = linkChip.replace("border-slate-200", "border-amber-300").replace("text-slate-700", "text-amber-800");

export default async function UpcomingExDividendPage() {
  const { today, data, groups, summaryText } = await loadPage();
  const todayYear = describeDate(today).year;
  const payGroups = data ? groupPaySoon(data.pay_soon, today) : [];
  const estimatedRows = data ? pickEstimatedUpcoming(data.ex_soon, today) : [];
  const monthLinks = upcomingMonthLinks();

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-5 md:px-8 md:py-7">
      <BreadcrumbJsonLd
        items={[
          { name: "除權息月曆", path: "/ex-dividend" },
          { name: "近期除權息", path: "/ex-dividend/upcoming" },
        ]}
      />
      <div className="mx-auto max-w-6xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/ex-dividend"
            className="inline-flex min-h-11 items-center text-sm font-bold text-slate-600 transition hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <ArrowLeft size={18} className="mr-2" aria-hidden="true" />
            除權息月曆
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 text-sm font-bold text-blue-700 transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <CalendarDays size={16} aria-hidden="true" />
            股利日曆（依發放日）
          </Link>
        </div>

        <header className="rounded-xl border border-slate-200 bg-white p-5 md:p-7">
          <p className="text-xs font-black tracking-[0.14em] text-blue-700">近期除權息</p>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950 md:text-3xl">
            近期除權息股票一覽
          </h1>
          <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-700">
            {!data
              ? "近期除權息資料暫時無法載入，請稍後重新整理。"
              : summaryText || `今天起 ${UPCOMING_DAYS} 天內目前沒有已公告的台股除權息。`}
          </p>
          <p className="mt-2 max-w-4xl text-xs leading-6 text-slate-500">
            想參與除權息，最晚要在「最後買進日」（除息日前一個交易日）收盤前買進；除息日當天才買進就領不到這次股利。資料範圍：今天（{shortDateWithWeekday(today)}）起 {UPCOMING_DAYS} 天。
          </p>
          {(groups.length > 1 || estimatedRows.length > 0) && (
            <nav aria-label="除息日" className="mt-4 flex flex-wrap gap-2">
              {estimatedRows.length > 0 && (
                <a href={`#${ESTIMATED_SECTION_ID}`} className={estimateChip}>
                  ETF 預估配息
                  <span className="ml-1 text-xs font-semibold text-slate-500">{estimatedRows.length} 檔</span>
                </a>
              )}
              {groups.length > 1 &&
                groups.map((group) => (
                  <a key={group.date} href={`#date-${group.date}`} className={linkChip}>
                    {relativeDayLabel(group.date, today)}
                    <span className="ml-1 text-xs font-semibold text-slate-500">{group.items.length} 檔</span>
                  </a>
                ))}
            </nav>
          )}
        </header>

        <EstimatedEtfSection rows={estimatedRows} showLastBuy />

        {groups.map((group) => (
          <section
            key={group.date}
            id={`date-${group.date}`}
            className="mt-4 scroll-mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white"
            aria-labelledby={`title-${group.date}`}
          >
            <h2
              id={`title-${group.date}`}
              className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-slate-200 bg-slate-50 px-4 py-3 text-base font-black text-slate-900"
            >
              <span>{groupTitle(group.date, today)} 除權息</span>
              <span className="text-xs font-bold text-slate-500">
                {group.isToday
                  ? "今天買進已無法參與"
                  : group.lastBuy
                    ? `最後買進日 ${shortDateWithWeekday(group.lastBuy.date)}${group.lastBuy.official ? "" : "（預估）"}`
                    : "最後買進日：除息日前一個交易日"}
                {" · "}
                {group.items.length} 檔
              </span>
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-slate-100 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-2" scope="col">股票</th>
                    <th className="px-3 py-2" scope="col">類型</th>
                    <th className="px-3 py-2 text-right" scope="col">現金股利</th>
                    <th className="px-3 py-2 text-right" scope="col">股票股利</th>
                    <th className="px-3 py-2 text-right" scope="col">事件參考殖利率</th>
                    <th className="px-4 py-2 text-right" scope="col">現金發放日</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {group.items.map((row, index) => (
                    <tr key={`${row.stock_code}-${row.ex_date}-${index}`} className="hover:bg-slate-50">
                      <th className="px-4 py-2.5" scope="row">
                        <Link
                          href={`/stock/${row.stock_code}`}
                          className="group inline-flex items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                        >
                          <span className="font-mono font-black text-slate-900 group-hover:text-blue-700">{row.stock_code}</span>
                          <span className="font-medium text-slate-600 group-hover:text-blue-700">{row.stock_name || "—"}</span>
                        </Link>
                      </th>
                      <td className="px-3 py-2.5 text-slate-600">{EVENT_TYPE_LABELS[getEventType(row)]}</td>
                      <td className="px-3 py-2.5 text-right font-medium text-slate-700">
                        {amountLabel(row.cash_dividend)}
                        <EstimateTag item={row} className="ml-1" />
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium text-slate-700">{amountLabel(row.stock_dividend)}</td>
                      <td className="px-3 py-2.5 text-right font-medium text-slate-700">{yieldLabel(row)}</td>
                      <td className="px-4 py-2.5 text-right text-slate-600">
                        {Number(row.cash_dividend || 0) > 0 ? payDateLabel(row.pay_date, todayYear) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

        {payGroups.length > 0 && (
          <section className="mt-4 rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-black text-slate-900">近 {PAY_SOON_DAYS} 天現金股利入帳</h2>
            <p className="mt-1 text-xs leading-6 text-slate-500">
              依現金發放日整理；實際入帳時間以券商與銀行作業為準。
              <Link href="/knowledge/dividend-pay-date" className="ml-1 font-bold text-blue-700 hover:underline">
                股利什麼時候入帳？
              </Link>
            </p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {payGroups.map((group) => (
                <div key={group.date} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <h3 className="text-sm font-black text-slate-900">
                    {relativeDayLabel(group.date, today)} 發放
                    <span className="ml-1 text-xs font-semibold text-slate-500">{group.items.length} 檔</span>
                  </h3>
                  <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                    {group.items.map((row, index) => (
                      <li key={`${row.stock_code}-${index}`}>
                        <Link href={`/stock/${row.stock_code}`} className="text-slate-700 hover:text-blue-700 hover:underline">
                          <span className="font-mono font-bold">{row.stock_code}</span> {row.stock_name}
                          <span className="ml-1 text-xs text-slate-500">{amountLabel(row.cash_dividend)}{estimateSuffix(row)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        <nav className="mt-4 flex flex-wrap gap-2" aria-label="相關頁面">
          {monthLinks.map((link) => (
            <Link key={link.href} href={link.href} className={linkChip}>
              {link.label} →
            </Link>
          ))}
          <Link href="/stock" className={linkChip}>個股股利總覽 →</Link>
          <Link href="/knowledge#ex-date" className={linkChip}>除息交易日是什麼 →</Link>
        </nav>

        <section className="mt-4 rounded-xl border border-slate-200 bg-white p-5 text-sm leading-7 text-slate-600">
          <h2 className="flex items-center gap-2 text-lg font-black text-slate-900">
            <ListFilter size={18} aria-hidden="true" /> 資料說明
          </h2>
          <p className="mt-2">
            最後買進日依台灣證券交易所公告的休市日計算；取不到官方休市日表時只排除週末，並標示「預估」。事件參考殖利率 = 該次現金股利 ÷ 該次除息前參考價，只反映單次配息，不是全年殖利率；超過 {YIELD_REVIEW_THRESHOLD}% 的數值標示「待複核」。
          </p>
          <p className="mt-2 text-xs text-slate-500">
            資料參考台灣證券交易所、櫃買中心與公開資訊觀測站，本頁僅供資料查詢，不構成投資建議。
            <Link href="/methodology" className="ml-1 font-bold text-blue-700 hover:underline">
              資料來源與計算方法
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
