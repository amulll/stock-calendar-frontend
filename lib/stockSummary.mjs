// 個股頁「先給答案」的摘要：頁面開頭的一句話與 meta description 共用。
// Google 說程式產生的描述要用各頁自己的資料、讀起來自然；競爭頁面也都把金額、除息日、最後買進日放在最前面。

import { getEventType } from "./exDividendMonths.mjs";

// 與個股頁 headline 規則相同：以有配發現金的場次為主（從未配過現金才看配股），
// 有未來事件取最近的一筆，否則取最近一次已發生的事件。
export function pickHeadlineEvent(history, today) {
  const rows = Array.isArray(history) ? history : [];
  const cashHistory = rows.filter((item) => Number(item?.cash_dividend) > 0);
  const dividendHistory = rows.filter(
    (item) => Number(item?.cash_dividend) > 0 || Number(item?.stock_dividend) > 0
  );
  const sourceList = cashHistory.length > 0 ? cashHistory : dividendHistory.length > 0 ? dividendHistory : rows;
  const futureEvents = sourceList.filter((item) => item?.ex_date && item.ex_date > today);
  if (futureEvents.length > 0) {
    const event = [...futureEvents].sort((a, b) => a.ex_date.localeCompare(b.ex_date))[0];
    return { event, isUpcoming: true };
  }
  // 全部都沒有 ex_date 時沿用原頁面行為：仍取第一筆（金額照常顯示，日期顯示「尚未公布」）
  const event =
    [...sourceList]
      .filter((item) => item?.ex_date)
      .sort((a, b) => b.ex_date.localeCompare(a.ex_date))[0] ||
    sourceList[0] ||
    null;
  return { event, isUpcoming: false };
}

// 1.72 → "1.72"、7.000001 → "7"、0.0485 → "0.0485"：最多 4 位小數並去掉尾端的 0
export function formatDividendAmount(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "0";
  return String(Number(number.toFixed(4)));
}

// "2026-12-10" → "2026/12/10"
export function formatSlashDate(isoDate) {
  const [year, month, day] = String(isoDate || "").slice(0, 10).split("-");
  if (!year || !month || !day) return "";
  return `${year}/${Number(month)}/${Number(day)}`;
}

function shortDate(isoDate) {
  const [, month, day] = String(isoDate || "").slice(0, 10).split("-");
  return month && day ? `${Number(month)}/${Number(day)}` : "";
}

const EX_LABELS = { cash: "除息日", stock: "除權日", both: "除權息日", none: "除息日" };

function amountText(event) {
  const cash = Number(event?.cash_dividend || 0);
  const stock = Number(event?.stock_dividend || 0);
  const parts = [];
  // ETF 投信公告的預估金額（實際金額公告後由後端換成官方金額）
  const estimate = event?.cash_dividend_status === "estimated" ? "（預估）" : "";
  if (cash > 0) parts.push(`現金股利 ${formatDividendAmount(cash)} 元${estimate}`);
  if (stock > 0) parts.push(`股票股利 ${formatDividendAmount(stock)} 元`);
  return parts.join("、");
}

// 回傳一句話摘要；沒有可用事件時回傳 null（呼叫端改用通用文字）
export function buildStockSummary({ stockName, stockCode, event, isUpcoming, today }) {
  if (!event?.ex_date) return null;
  const amount = amountText(event);
  if (!amount) return null;
  const subject = `${stockName} (${stockCode})`;
  const exLabel = EX_LABELS[getEventType(event)];
  const exDate = formatSlashDate(event.ex_date);
  const payDate = event.pay_date ? formatSlashDate(event.pay_date) : "";

  if (isUpcoming) {
    const lastBuy = event.last_buy_date
      ? `（最後買進日 ${shortDate(event.last_buy_date)}${event.last_buy_date_status === "official_twse" ? "" : "，預估"}）`
      : "";
    const pay = payDate ? `發放日 ${payDate}` : "發放日尚未公布";
    return `${subject} 最新一期${amount}，${exLabel} ${exDate}${lastBuy}，${pay}。`;
  }

  const paid = event.pay_date && today && event.pay_date.slice(0, 10) <= today;
  const pay = payDate ? (paid ? `已於 ${payDate} 發放` : `將於 ${payDate} 發放`) : "發放日尚未公布";
  return `${subject} 最近一期${amount}，${exLabel} ${exDate}，${pay}。`;
}

// Dataset 結構化資料的 description：Google 要求 50～5000 字元。
// 寫出收錄期間與事件數，名稱再短也會超過 50 字元（另有最低長度保險）。
export const DATASET_DESCRIPTION_MIN_LENGTH = 50;

export function buildDatasetDescription({ stockName, stockCode, history }) {
  const dates = (Array.isArray(history) ? history : [])
    .map((item) => (item?.ex_date ? String(item.ex_date).slice(0, 10) : ""))
    .filter(Boolean)
    .sort();
  const span =
    dates.length > 0
      ? `${formatSlashDate(dates[0])} 至 ${formatSlashDate(dates[dates.length - 1])} 共 ${dates.length} 次除權息事件`
      : "歷年除權息事件";
  const text = `收錄 ${stockName} (${stockCode}) ${span}的除權息日、現金股利、股票股利、發放日、事件參考價、殖利率與填息天數，資料參考臺灣證券交易所、證券櫃檯買賣中心與公開資訊觀測站。`;
  return text.length >= DATASET_DESCRIPTION_MIN_LENGTH
    ? text
    : `${text}由 uGoodly 整理，可免費查詢。`;
}

export function buildStockMetaDescription({ stockName, stockCode, history, today }) {
  const { event, isUpcoming } = pickHeadlineEvent(history, today);
  const summary = buildStockSummary({ stockName, stockCode, event, isUpcoming, today });
  if (!summary) {
    return `查詢 ${stockName} (${stockCode}) 現金股利發放日、除權息日期、歷年配息與殖利率；股利試算採換算至目前股份基準的每股金額。`;
  }
  return `${summary}查詢歷年配息、殖利率與填息紀錄。`;
}
