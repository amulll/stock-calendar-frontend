import assert from "node:assert/strict";

const baseUrl = process.env.SMOKE_BASE_URL || "https://ugoodly.com";

async function fetchText(path) {
  const separator = path.includes("?") ? "&" : "?";
  const response = await fetch(`${baseUrl}${path}${separator}cb=${Date.now()}-${Math.random()}`, {
    headers: { "User-Agent": "uGoodly-production-smoke/1.0" },
  });
  assert.equal(response.status, 200, `${path} returned HTTP ${response.status}`);
  return response.text();
}

function robotsContent(html) {
  return html.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i)?.[1]
    || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']robots["']/i)?.[1]
    || "";
}

const [deepPage, thinPage, sitemap, homePage, stockIndexPage] = await Promise.all([
  fetchText("/stock/5904"),
  fetchText("/stock/8084"),
  fetchText("/sitemap.xml"),
  fetchText("/"),
  fetchText("/stock"),
]);

function stockHrefs(html) {
  return new Set([...html.matchAll(/href=["']\/stock\/([A-Z0-9]+)["']/g)].map((match) => match[1]));
}

assert.ok(Buffer.byteLength(deepPage, "utf8") >= 50_000, "5904 SSR HTML fell below 50 KB");
assert.match(deepPage, /寶雅/, "5904 SSR HTML is missing the company name");
assert.match(robotsContent(deepPage), /(^|\s|,)index(\s|,|$)/i, "5904 is not indexable");
assert.doesNotMatch(robotsContent(deepPage), /noindex/i, "5904 unexpectedly has noindex");
assert.match(robotsContent(thinPage), /noindex/i, "8084 is not marked noindex");

const stockUrls = sitemap.match(/<loc>https:\/\/ugoodly\.com\/stock\/[^<]+<\/loc>/g) || [];
// lastmod 只在後端有 content_updated_at 時輸出（見 app/sitemap.js），既有資料多半沒有，因此不檢查數量
assert.ok(stockUrls.length >= 1_000, `sitemap only contains ${stockUrls.length} stock URLs`);
assert.match(sitemap, /<loc>https:\/\/ugoodly\.com\/stock\/5904<\/loc>/, "5904 is missing from sitemap");
assert.doesNotMatch(sitemap, /<loc>https:\/\/ugoodly\.com\/stock\/8084<\/loc>/, "8084 should not be in sitemap");
assert.match(sitemap, /<loc>https:\/\/ugoodly\.com\/stock<\/loc>/, "stock index is missing from sitemap");

const relatedStockLinks = stockHrefs(deepPage);
assert.ok(relatedStockLinks.size >= 12, `5904 only exposes ${relatedStockLinks.size} related stock links`);
assert.match(deepPage, /href=["']\/ex-dividend\/\d{4}-\d{2}["']/, "5904 history table has no month-page links");

// 首頁日曆在 hydration 後才渲染，SSR HTML 必須另有可跟隨的個股與月份連結
const homeStockLinks = stockHrefs(homePage);
assert.ok(homeStockLinks.size >= 10, `homepage only exposes ${homeStockLinks.size} stock links`);
assert.match(homePage, /href=["']\/ex-dividend\/\d{4}-\d{2}["']/, "homepage has no month-page links");
assert.match(homePage, /href=["']\/stock["']/, "homepage does not link the stock index");

const stockIndexLinks = stockHrefs(stockIndexPage);
assert.match(robotsContent(stockIndexPage), /(^|\s|,)index(\s|,|$)/i, "stock index is not indexable");
assert.ok(
  stockIndexLinks.size >= stockUrls.length * 0.95,
  `stock index lists ${stockIndexLinks.size} stocks but sitemap has ${stockUrls.length}`
);

// 小寫代號要 308 轉到大寫正式網址，不能是 200 的 noindex 空頁
const lowercase = await fetch(`${baseUrl}/stock/00400a`, { redirect: "manual" });
assert.ok([301, 308].includes(lowercase.status), `lowercase stock code returned HTTP ${lowercase.status}`);
assert.match(lowercase.headers.get("location") || "", /\/stock\/00400A$/, "lowercase redirect target is wrong");

console.log(JSON.stringify({
  baseUrl,
  stockUrls: stockUrls.length,
  deepPageBytes: Buffer.byteLength(deepPage, "utf8"),
  relatedStockLinks: relatedStockLinks.size,
  homeStockLinks: homeStockLinks.size,
  stockIndexLinks: stockIndexLinks.size,
  lowercaseRedirect: `${lowercase.status} ${lowercase.headers.get("location")}`,
  deepRobots: robotsContent(deepPage),
  thinRobots: robotsContent(thinPage),
}, null, 2));
