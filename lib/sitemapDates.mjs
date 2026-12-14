// sitemap lastmod 的日期規則。Google 只在 lastmod「一直都準確」時才會採用，
// 所以只能放「頁面主要內容真的改了」的日期：股利資料變動（後端 content_updated_at）或版面改版。
// 改了下列頁面的主要內容（不是樣式、不是頁尾）時，才更新對應日期；只改小地方不要動，否則 Google 會不再信任。

// 個股頁版面改版日：2026-12-02 開頭摘要句、H1、最後買進日、meta description 改為實際股利資料
export const STOCK_PAGE_REVISED_AT = "2026-12-02T00:00:00+08:00";

// 固定頁面的主要內容改版日（沒有列出的頁面不輸出 lastmod）
export const STATIC_PAGE_REVISED_AT = {
  "/": "2026-11-30T00:00:00+08:00", // 首頁新增伺服器端探索連結區
  "/knowledge": "2026-12-04T00:00:00+08:00", // 新增 2026 存股回顧入口
  "/knowledge/dividend-pay-date": "2026-12-02T00:00:00+08:00", // 新文章
  "/knowledge/2026-dividend-investing-review": "2026-12-14T00:00:00+08:00", // 12/14 數字更新
  "/data-terms": "2026-12-02T00:00:00+08:00", // 新頁面
};

function toDate(value) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) ? null : parsed;
}

// 取最新的有效日期；全部無效時回傳 undefined（sitemap 不輸出 lastmod）
export function latestDate(...values) {
  const dates = values.map(toDate).filter(Boolean);
  if (dates.length === 0) return undefined;
  return new Date(Math.max(...dates.map((date) => date.valueOf())));
}

// 個股頁：股利資料變動日與版面改版日取較新者
export function stockPageLastModified(contentUpdatedAt) {
  return latestDate(contentUpdatedAt, STOCK_PAGE_REVISED_AT);
}

export function staticPageLastModified(path) {
  return latestDate(STATIC_PAGE_REVISED_AT[path]);
}
