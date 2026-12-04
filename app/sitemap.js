import { getServerBackendUrl } from "../lib/backend";
import { getExMonthDividends } from "../lib/exDividendData";
import { getMonthWindow, latestContentUpdate, monthSlug } from "../lib/exDividendMonths.mjs";
import { staticPageLastModified, stockPageLastModified } from "../lib/sitemapDates.mjs";

const MONTH_FETCH_BATCH = 7;

const BASE_URL = "https://ugoodly.com";

// lastmod 只用後端 dividends.content_updated_at（股利內容實際變動時間）。
// 不用 updated_at：它會被每日股價同步與填息檢查推進，過去月份也每天更新，Google 會因此忽略整份 sitemap 的時間訊號。
// 欄位上線前的舊資料為 null，此時不輸出 lastmod，而不是填假日期。
// 個股頁與部分固定頁另外考慮版面改版日（lib/sitemapDates.mjs），取較新者。
function asLastModified(value) {
  if (!value) return undefined;
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) ? undefined : parsed;
}

// 只列出確定有資料的除權息月份頁；抓取失敗或空月份（頁面為 noindex）不列入。
// 與月份頁共用同一個後端位址與 fetch 快取；分批請求以避開後端每分鐘限流。
async function getExDividendMonthRoutes() {
  const months = getMonthWindow();
  const results = [];
  for (let start = 0; start < months.length; start += MONTH_FETCH_BATCH) {
    const batch = months.slice(start, start + MONTH_FETCH_BATCH);
    results.push(
      ...(await Promise.all(batch.map((value) => getExMonthDividends({ ...value, revalidate: 86400 }))))
    );
  }
  return months.flatMap((value, index) => {
    const result = results[index];
    if (!result.ok || result.rows.length === 0) return [];
    return [
      {
        url: `${BASE_URL}/ex-dividend/${monthSlug(value)}`,
        lastModified: asLastModified(latestContentUpdate(result.rows)),
        changeFrequency: "weekly",
        priority: 0.7,
      },
    ];
  });
}

export default async function sitemap() {
  const apiUrl = getServerBackendUrl();
  const serviceToken = process.env.SERVICE_TOKEN;
  const staticRoutes = [
    { url: BASE_URL, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/screener`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/ranking/consecutive-dividend`, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/ranking/high-yield`, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/ex-dividend`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE_URL}/ex-dividend/upcoming`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/stock`, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/knowledge`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/knowledge/stock-split-dividend-yield`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/knowledge/dividend-pay-date`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE_URL}/knowledge/2026-dividend-investing-review`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE_URL}/methodology`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/about`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${BASE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/disclaimer`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/data-terms`, changeFrequency: "yearly", priority: 0.3 },
  ].map((route) => {
    const lastModified = staticPageLastModified(route.url.slice(BASE_URL.length) || "/");
    return lastModified ? { ...route, lastModified } : route;
  });

  const monthRoutes = await getExDividendMonthRoutes();

  try {
    const response = await fetch(`${apiUrl}/api/stocks/seo-index`, {
      next: { revalidate: 86400 },
      headers: {
        "User-Agent": "Nextjs-Sitemap-Generator",
        "X-Service-Token": serviceToken,
      },
    });
    if (!response.ok) throw new Error(`SEO index API returned ${response.status}`);

    const stocks = await response.json();
    const stockRoutes = stocks.map((stock) => ({
      url: `${BASE_URL}/stock/${stock.stock_code}`,
      // 後端 last_modified 是 content_updated_at 的最大值（可能為 null），與個股頁改版日取較新者
      lastModified: stockPageLastModified(stock.last_modified),
      changeFrequency: "weekly",
      priority: 0.8,
    }));
    return [...staticRoutes, ...monthRoutes, ...stockRoutes];
  } catch (error) {
    console.error("[Sitemap] SEO stock inventory unavailable:", error);
    // Do not fall back to every stock row: a partial sitemap is safer than
    // re-advertising thin pages when the eligibility source is unavailable.
    return [...staticRoutes, ...monthRoutes];
  }
}
