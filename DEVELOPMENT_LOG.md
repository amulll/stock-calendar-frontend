# Technical Development Log

## 2026-12-18 — Event Yield Uses Verified Prices; Annual Sums in Current Shares

- Status: implemented locally, not deployed (depends on the backend change above)
- Priority: high
- Area: Data correctness, Dividend Display
- Files:

  - lib/yieldMetrics.mjs, tests/yieldMetrics.test.mjs
  - components/stock/StockHistoryTable.js, components/DividendChart.js
  - components/ranking/RankingPage.js, app/methodology/page.js
  - scripts/annual-review/annual_review.py
- Why: Historical yields divided announced dividends by split-adjusted prices, and annual sums mixed pre- and post-split per-share amounts. The backend now marks each reference price and exposes current-share amounts on every payload.
- Impact: `getEventYield` returns null when `reference_price_status` is `review_required` or `missing`; behaviour is unchanged when the field is absent (older payloads). History table: single-event yield uses `getEventYield` (was backend `yield_rate`), unverified rows show 「待核對」 for yield and price, 「股利(年)」 sums `adjusted_cash_dividend` and shows 「按現行股數換算」 (or 「原公告值」 when a conversion is unavailable; not shown for older payloads without the new fields), plus a footnote. Annual chart uses the same sum; detail mode keeps announced values. Calendar/agenda holding amounts are unchanged (cash × the user's share count; whether past pre-split events should use current shares is left for a separate decision). Ranking and methodology copy state the official price source and the current-share sum. Annual review script treats unverified prices as missing and sums stability years in current shares.
- Validation: `bun test tests/` 73 passed (5 new); `bun build --no-bundle` syntax check on changed components. `next build` not run locally (no node_modules).

## 2026-12-14 — Annual Review Statistics Script

- Status: done
- Priority: medium
- Area: Content tooling
- Files:

  - scripts/annual-review/annual_review.py
  - app/knowledge/2026-dividend-investing-review/page.js
  - app/knowledge/2026-dividend-investing-review/reviewData.mjs
- Why: The 2026 review article's figures came from one-off scratch scripts. The full-year rewrite in January (cutoff 12/31) needs the same calculations, and the figures should be traceable.
- Impact: New Python script (standard library only, no new dependency; not part of the Next.js build). Subcommands: `fetch` (public `/api/dividends/by-ex-month` for 2012 onward at 2.2 s per request to stay under 30/min, `/api/screener`, TWSE OpenAPI `t187ap03_L`), `stats` (events, yields, fill rates, stability), `etf` (frequency, income composition, popular ETFs) and `review-data` (writes `SCREEN_RESULTS` and `POPULAR_ETFS`). Year, cutoff and fill-rate cutoff are parameters. Records with pay date outside 0–100 days of the ex-date, or a second record with the same code and pay date, are excluded and listed on stderr. The data directory stays outside the repo. Re-running with the 12/14 data reproduced the published figures, except the 2024 equity ETF count in the event chart, which goes back to 200 (the 12/14 update had counted the 0-cash duplicate 00896 2024-06-20). 00878 `px0` (not displayed) updated to the 2026-02-26 price.
- Validation: `stats`, `etf` and `review-data` outputs diffed against the 12/14 recompute: same apart from header wording and the 00896 row; `SCREEN_RESULTS` identical (112); `POPULAR_ETFS` differs only in December amounts announced after the 11/30 cutoff, which were not written. `bun test tests/` 68 passed.

## 2026-12-14 — 2026 Review Article: Recomputed Figures

- Status: done
- Priority: medium
- Area: Content, SEO
- Files:

  - app/knowledge/2026-dividend-investing-review/page.js
  - app/knowledge/2026-dividend-investing-review/reviewData.mjs
  - lib/sitemapDates.mjs
- Why: Backend data changed after publication: 376 stock-only (配股不配息) events were added, stock-dividend amounts were corrected from ratio to NT$, and ETF ex-dates now follow official data (e.g. 00878 2026-02-26 instead of 02-20). The article's statistics were recomputed with the same 11/30 cutoff.
- Impact: Updated figures: total events 2,676 (2025 same window 2,458, +9%; 2024 equity ETF stays 200 because the 0-cash duplicate 00896 2024-06-20 is excluded; stocks 1,619 → 1,568, so the "個股持平" claim became "個股減少約 3%"), stock monthly August 256, December scheduled 131, stock-dividend events 137, cash-dividend up/down 607/636, equity ETF 30-day fill 82.6%, ETF income composition 394 events (65.5% capital gains / 34.0% dividends), ETF frequency table, and 00878 yield sum 10.84%. Yields, stock fill rates, stability and the 112-stock screen are unchanged. Added `MODIFIED_AT` (used for `dateModified` and shown as 「更新」 in the byline), a 12/14 update note in the method section, and bumped the sitemap `lastmod`.
- Validation: `bun test tests/` 68 passed; `bun build --no-bundle` syntax check on the page. `next build` not run locally (no node_modules); the VPS build covers it.

## 2026-12-14 — Proxy Always Sends X-Proxy-Client-IP

- Status: done
- Priority: high
- Area: Security, Rate Limiting
- Files:

  - app/api/proxy/[...path]/route.js
- Why: The backend now exempts frontend-server calls (service token without `X-Proxy-Client-IP`) from rate limiting, so SSR/ISR page rendering no longer shares one per-container bucket. Browser requests through the proxy must therefore always carry the header, or they would not be limited.
- Impact: `/api/proxy` sends `X-Proxy-Client-IP` on every request. The value is `request.ip`, then Caddy's `X-Real-IP`, then `"unknown"` (one shared bucket, still limited). No change for users. Corrected the comment: Caddy sets `X-Real-IP {client_ip}`, which resolves to `CF-Connecting-IP` behind Cloudflare.
- Validation: `bun test tests/` 68 passed. A scratch bun test with a mocked `next/server` and `fetch` confirmed the header is the real IP when `x-real-ip` is present and `"unknown"` otherwise. `next build` was not run (one-line change in a route handler).

## 2026-12-11 — 「ETF 預估配息金額」 Section on Upcoming and Month Pages

- Status: done
- Priority: high
- Area: SEO, Dividend Display
- Files:

  - components/EstimatedEtfSection.js
  - lib/upcomingDividends.mjs
  - app/ex-dividend/upcoming/page.js
  - app/ex-dividend/[month]/page.js
  - tests/upcomingDividends.test.mjs
- Why: SEO review (2026-12-11) found that Google's 2026 core updates favour original, non-commodity data and that AI Overviews absorb generic explanations. Issuer estimates published about two weeks before the official amount are data that competing pages and AI answers usually lack, so they should be prominent instead of only a small tag in long tables.
- Impact: New `EstimatedEtfSection` (h2 「ETF 預估配息金額（投信已公告）」, anchor `#etf-estimates`) lists rows with `cash_dividend_status: "estimated"` whose ex-date is today or later, sorted by ex-date then code (`pickEstimatedUpcoming`). Columns: ETF, estimated cash (second column so it shows on phones without scrolling), ex-date, last buy date (upcoming page only, from `/api/dividends/upcoming`), and pay date. On `/ex-dividend/upcoming` it sits under the header with an amber 「ETF 預估配息 N 檔」 jump chip. On month pages it sits under the header and only appears for the current and future months. No backend or API change.
- Validation: `bun test tests/` 68 passed (1 new); `next build` passed; `next start` against the mock backend at 390 px and 1280 px: the section renders on the upcoming and December pages, not on a past month, with no page-level horizontal overflow and no console errors.

## 2026-12-10 — 「預估」 Label for ETF Estimated Cash Amounts

- Status: done (deploy together with backend `cash_dividend_status`)
- Priority: high
- Area: Dividend Display
- Files:

  - lib/dividendEvent.js
  - components/EstimateTag.js
  - components/CalendarGrid.js
  - components/AgendaList.js
  - components/DividendModal.js
  - components/StockModal.js
  - components/UpcomingFocus.js
  - components/stock/StockHistoryTable.js
  - components/stock/StockSeoArticle.js
  - app/stock/[id]/page.js
  - app/ex-dividend/upcoming/page.js
  - app/ex-dividend/[month]/page.js
  - lib/stockSummary.mjs
  - tests/estimatedAmount.test.mjs
- Why: The backend now fills ETF amounts from the issuer's estimate about two weeks before the ex-date, and marks them `cash_dividend_status: "estimated"` until the final amount is announced.
- Impact: `isEstimatedAmount` / `estimateSuffix` in `lib/dividendEvent.js` (and `dividendAmountLabel`). Amount cells in the calendar grid, stock history table, upcoming and month tables get an amber 「預估」 tag (`EstimateTag`, tooltip 「投信公告的預估金額，實際金額公告後更新」). Text labels (agenda, modals, upcoming focus, stock page 「現金股利（預估）」, SEO article, summary sentence and meta description) get 「（預估）」. Rows without the field (old cache) display as before.
- Validation: `bun test tests/` 67 passed (3 new); `next build` passed; `next start` against a mock backend with estimated rows: stock page, month page and upcoming page show the tag and text, and confirmed rows show no label.

## 2026-12-04 — Knowledge Article: 2026 Dividend Investing Review (2026 存股回顧與 2027 觀察)

- Status: done
- Priority: medium
- Area: SEO, Content
- Files:

  - app/knowledge/2026-dividend-investing-review/page.js
  - app/knowledge/2026-dividend-investing-review/reviewData.mjs
  - app/knowledge/page.js
  - components/SeoContent.js
  - app/sitemap.js
  - lib/sitemapDates.mjs
- Why: Owner wants regular data-driven articles to grow search visibility beyond stock-code queries; 「2026／2027 存股」 searches peak from December to January.
- Impact: New `/knowledge/2026-dividend-investing-review` (Article + FAQPage + BreadcrumbList), framed as data observation, not stock recommendation (disclaimer at the end only, per owner). Sections: 2026 overview (2,675 events Jan 1–Nov 30 vs 2,403 a year earlier; 77% of stock events in Jun–Aug), stock yield distribution by year and by TWSE industry (2026 median 3.12%), fill rates for the same Jan–Sep window 2022–2026 (30-day 67.3% in 2026) and by single-event yield bucket, consecutive cash-dividend years since 2016 (787 stocks every year), ETF frequency / income composition / 16 popular ETFs, cash-flow notes (pay-date gap, quarterly cycles for monthly income, NHI premium, dividend tax options), and a transparent 3-condition screen (1,468 → 787 → 312 → 112 stocks, sorted by code, collapsed in `<details>`). Linked from `/knowledge`, homepage knowledge links and the sitemap; links out to ranking, month, upcoming, screener and stock pages.
- Validation: `bun test tests/`; `next build` + `next start` against the mock backend: 200, Article + FAQPage + BreadcrumbList, no console errors, no page-level horizontal overflow at 390 px and 1280 px. Statistics computed from production `/api/dividends/by-ex-month` (2012–2026) on 2026-12-03 and are static in the page; 105 anomalous records (duplicate pay date, or pay date more than 100 days after the ex-date — mostly ETFs with ex-dates recorded around 2017) were excluded from the statistics.
- Next: Update with full-year 2026 numbers in early January 2027 (bump `dateModified` and the sitemap revision date). The anomalous duplicate records still exist in the production database and need a separate backend cleanup.

## 2026-12-03 — Dataset description Minimum Length

- Status: done
- Priority: medium
- Area: Structured Data
- Files:

  - lib/stockSummary.mjs
  - tests/stockSummary.test.mjs
  - app/stock/[id]/page.js
- Why: Search Console flagged 「description 欄位中的字串長度無效」 on stock-page Dataset markup (e.g. 00986D, 00950B, 00714, 3289 宜特, 6116 彩晶). Google requires 50–5,000 characters; the old template 「{名稱} ({代號}) 的除權息日…資料。」 fell to ~40 characters for short names, and blocked "Validate fix" for the license issue.
- Impact: `buildDatasetDescription` states the coverage (first–last ex-date and event count), the fields and the sources (~110 characters), with a guard that appends a short sentence if ever below 50. Visible page text unchanged.
- Validation: `bun test tests/` (64 passed, 1 new covering short names and empty history); `next build` + `next start` against the mock backend: Dataset description 111–114 characters with `license` intact.
- Next: Owner restarts "Validate fix" for both Dataset issues in Search Console.

## 2026-12-03 — Sitemap lastmod Reflects Page Revisions

- Status: done
- Priority: medium
- Area: Sitemap
- Files:

  - lib/sitemapDates.mjs
  - tests/sitemapDates.test.mjs
  - app/sitemap.js
- Why: Stock pages' main content changed site-wide on 2026-12-02 (answer-first summary, H1, last buy date, data-driven descriptions), but sitemap lastmod only followed `content_updated_at`, so Google had no signal to recrawl the 1,938 stock pages; the homepage, `/knowledge`, and the new article / data terms page had no lastmod at all.
- Impact: Stock URLs use the newer of the backend `last_modified` (max `content_updated_at`) and `STOCK_PAGE_REVISED_AT` (2026-12-02 Taipei). Static routes listed in `STATIC_PAGE_REVISED_AT` get their real revision date (`/` 2026-11-30, `/knowledge`, `/knowledge/dividend-pay-date`, `/data-terms` 2026-12-02); other static routes, month pages and daily-changing pages (`/ex-dividend/upcoming`, `/stock`, rankings, screener) stay without lastmod or keep the content-based date. Rule documented in the module: bump these constants only for main-content changes, never for styling or footer edits, so Google keeps trusting lastmod.
- Validation: `bun test tests/` (63 passed, 3 new); `next build` + `next start` against the mock backend: every stock URL carries `2026-12-01T16:00:00.000Z` (Taipei 12-02), listed static pages carry their dates, others none.
- Next: Owner resubmits the sitemap in Search Console after deploy.

## 2026-12-02 — Calendar Subscription: One-click Add and Stock-page Entry

- Status: done (frontend only; backend feed unchanged)
- Priority: medium
- Area: Calendar Subscription, Retention
- Files:

  - lib/calendarFeed.mjs
  - tests/calendarFeed.test.mjs
  - lib/calendarSubscribe.js
  - components/CalendarSubscribeGuide.js
  - components/stock/StockWatchlistActions.js
  - components/FilterBar.js
  - components/WatchlistModal.js
  - components/PortfolioModal.js
- Why: The ICS subscription already worked in production (`/api/proxy/api/calendar.ics?codes=…`, verified 2026-12-02) but only offered "copy the link and paste it into your calendar", had no stock-page entry, and never told users the URL is a snapshot of the watchlist.
- Impact: `CalendarSubscribeGuide` now shows 「加入 Google 日曆」 (`calendar.google.com/calendar/r?cid=webcal://…`) and 「加入 Apple 日曆」 (`webcal://…`) buttons plus a copy-link fallback; notes that adding/removing watchlist stocks requires re-subscribing (`isWatchlist`) and warns when the list exceeds the backend's 60-code cap; a failed clipboard copy shows the URL for manual copying. Callers pass `codes` from their own watchlist state (FilterBar `watchlistSet`, WatchlistModal / PortfolioModal `watchlist`) so the links follow edits made while the guide is open; stock pages get a 「訂閱除息與入帳提醒」 button (`aria-expanded`/`aria-controls`) that subscribes just that stock. Feed URLs are built by `buildCalendarFeedUrl` (dedupe, uppercase, 60 cap) shared with `subscribeToCalendar`. Analytics `calendar_subscribe` gains `google` / `apple` results and per-entry `source`.
- Validation: `bun test tests/` (60 passed, 4 new; the package script is `node --test`, Node is not installed on this machine so Bun's node:test runner was used); `next build`; headless browser on `/stock/0056` at 390/1280 px: button toggles the guide (`aria-expanded`), Google/Apple hrefs carry `codes=0056` only (ignores the stored watchlist), close works, no page errors. Not verified: the Google one-click flow while signed in, and the Apple `webcal://` hand-off on a real device.
- Not done (owner chose frontend only): backend DTSTAMP/line folding, last-buy-date events, feed caching, and the 30/min per-IP limit that Google's shared fetchers may hit as subscriptions grow.

## 2026-12-02 — Knowledge Article: When Dividends Arrive (股利什麼時候入帳)

- Status: done
- Priority: medium
- Area: Editorial Content, Internal Linking
- Files:

  - app/knowledge/dividend-pay-date/page.js
  - app/knowledge/page.js
  - components/SeoContent.js
  - app/ex-dividend/upcoming/page.js
  - app/stock/[id]/page.js
  - app/sitemap.js
- Why: 「股利入帳日／股利什麼時候入帳」 is the angle where uGoodly's pay-date-first calendar differs from the large incumbents; the knowledge page only said 「3 ~ 5 週」 with no source.
- Impact: New `/knowledge/dividend-pay-date` (Article + BreadcrumbList): last buy date / ex-date / pay date definitions with a 2330 timeline, original statistics from 5,131 cash events (ex-dates 2025-01 to 2026-11 with a pay date: stocks median 28 days, IQR 24–30, p90 34; ETFs median 24, IQR 23–27, p90 29; no weekend pay dates, Friday 38%), why the credited amount is lower (NHI supplementary premium 2.11% on a single payment ≥ NT$20,000, capped at NT$10M; remittance fee commonly NT$10 but varies), stock dividends via TDCC book-entry, how to look up dates and amounts, and a source list (TWSE investor QA, NHI 2026 document, TDCC corpAction and eNotice). Unverified claims from the old knowledge card (fixed 3–5 weeks, holiday postponement) were replaced with the statistics in both visible text and the FAQPage JSON-LD. Linked from `/knowledge`, the homepage knowledge links, the upcoming page payout block, every stock page schedule card, and the sitemap.
- Validation: `bun test tests/` (56 passed); `next build` + `next start` against the mock backend: 200, self canonical, Article + BreadcrumbList, links from `/`, `/knowledge`, `/stock/0056`, `/ex-dividend/upcoming` and sitemap; 390 px screenshot checked (stats table fits without horizontal scroll). Statistics were computed from the production `/api/dividends/by-ex-month` data on 2026-12-02 and are static in the page.

## 2026-12-02 — Data Terms Page; Dataset license

- Status: done
- Priority: low
- Area: Structured Data, Legal Pages
- Files:

  - app/data-terms/page.js
  - app/stock/[id]/page.js
  - app/sitemap.js
  - components/Footer.js
- Why: Search Console flagged the stock-page Dataset structured data with a non-critical "license field missing" issue; the site had no data usage terms at all. Owner chose a custom terms page over removing the Dataset markup.
- Impact: New `/data-terms` (owner-approved wording): personal, teaching, news and research use may quote small amounts with attribution to uGoodly and the original sources; bulk/automated scraping, republishing most of the data, or commercial use needs written consent (contact@ugoodly.com); raw TWSE/TPEX/MOPS data keeps its own terms. Stock-page Dataset JSON-LD gains `"license": "https://ugoodly.com/data-terms"`. Linked from the footer and sitemap; BreadcrumbList on the page.
- Validation: `bun test tests/` (56 passed); `next build` + `next start` against the mock backend: `/data-terms` 200 with self canonical, `/stock/0056` Dataset `license` present, footer and sitemap links present.
- Next: After deploy, use "Validate fix" on the Dataset issue in Search Console.

## 2026-11-30 — Upcoming Ex-Dividend Page; Slimmer Screener Payload

- Status: done (frontend only; no backend change)
- Priority: medium
- Area: SEO Landing Pages, Performance
- Files:

  - app/ex-dividend/upcoming/page.js
  - lib/upcomingDividends.mjs
  - tests/upcomingDividends.test.mjs
  - app/sitemap.js
  - components/HomeDiscoveryLinks.js
  - app/ex-dividend/page.js
  - components/Footer.js
  - lib/screenerPayload.mjs
  - tests/screenerPayload.test.mjs
  - app/screener/page.js
  - components/screener/ScreenerClient.js
- Why: GSC queries already include 「今日除息股票」「最近 除息 股票」「除息日查詢」 with no page targeting them. `/screener` HTML was 1.37 MB, 1.3 MB of it RSC flight data: all ~1,900 backend rows passed whole to the client, each repeating 23 field names (7 never read client-side) plus two timestamps the client only reduces to a max.
- Impact: New `/ex-dividend/upcoming` (ISR `revalidate = 600`; `/api/dividends/upcoming?days=30`, same backend cache as the homepage widget; not force-dynamic because that turns every fetch into no-store) groups events by ex-date with 今天/明天 labels, per-date last buy date (「預估」 when not `official_twse`; today's group says it is too late to buy), a next-14-days cash payout block, links to current/next month pages, `/stock` and the knowledge article, BreadcrumbList, and an answer-first summary used as the meta description; `noindex` when the backend fails or nothing is upcoming. Linked from the homepage discovery block, `/ex-dividend`, footer and sitemap (daily, 0.9). `/screener` now passes `packScreenerRows(rows)` — 14 client-read fields as value arrays plus precomputed `priceUpdatedAt` / `dividendMaintainedAt` — and ScreenerClient unpacks once with `useMemo`; filtering/sorting code is unchanged. Ranking pages still receive full rows server-side.
- Validation: `bun test tests/` (56 passed); `next build` + `next start` against a mock backend with 1,900 screener rows: `/screener` HTML 244 KB (vs 1.37 MB in production with real data), 「全市場 1900 檔」, 50 SSR rows, update dates intact, dropped fields absent; `/ex-dividend/upcoming` 200 + `index, follow` + self canonical + breadcrumb, group headers and summary as expected; homepage and sitemap link it.

## 2026-11-30 — Answer-first Stock Pages, Breadcrumbs, Display Fixes

- Status: done (deploy after backend `last_buy_date` on `/api/stock/{id}`)
- Priority: medium
- Area: On-page SEO, Structured Data
- Files:

  - lib/stockSummary.mjs
  - tests/stockSummary.test.mjs
  - app/stock/[id]/page.js
  - components/DividendCalculator.js
  - lib/seoLinks.mjs
  - tests/seoLinks.test.mjs
  - components/BreadcrumbJsonLd.js
  - app/ex-dividend/page.js
  - app/ex-dividend/[month]/page.js
  - app/stock/page.js
  - components/ranking/RankingPage.js
  - app/page.js
- Why: Ranking competitor pages (news and dividend notices) lead with the amount, ex-date, pay date and last buy date; uGoodly stock pages used one templated description for all 1,938 pages, an H1 with only the stock name, and never showed the last buy date. Google's snippet guidance says identical or similar descriptions across a site are not helpful, while programmatic descriptions built from page data are fine. Month/index/ranking pages had no structured data; the homepage still declared a `SearchAction` that the site does not handle.
- Impact: `lib/stockSummary.mjs` holds the headline-event rule (moved from the page, unchanged) plus a one-sentence summary such as 「台積電 (2330) 最新一期現金股利 7 元，除息日 2026/12/10（最後買進日 12/9），發放日 2027/1/7。」, used as the meta/OG description and as the first line under the H1. H1 is now 「{名稱} ({代號}) 股利與除息日」. The schedule card shows 最後買進日 for upcoming events (「預估」when the backend status is not `official_twse`). Calculator amounts use `formatDividendAmount` (7.000001 → 7). `/ex-dividend`, `/ex-dividend/YYYY-MM`, `/stock` and both ranking pages emit BreadcrumbList. Homepage WebSite JSON-LD drops `SearchAction`. Titles are unchanged.
- Validation: `bun test tests/` (47 passed); `next build` + `next start` against the mock backend: description/summary/H1 text, 最後買進日 2026-12-09 in the schedule card, calculator 「7 元」, 股價更新至 2026-11-27 when the backend provides `last_trade_date`, breadcrumb trails on all five pages, no `SearchAction`.

## 2026-11-30 — Restore Sitemap lastmod from content_updated_at

- Status: done (deploy after backend migration `20261130_0008`)
- Priority: medium
- Area: Sitemap
- Files:

  - app/sitemap.js
  - lib/exDividendMonths.mjs
  - tests/exDividendMonths.test.mjs
  - ROADMAP.md
- Why: The earlier entry today removed lastmod because backend timestamps were bumped by daily price/fill writes. The backend now records `dividends.content_updated_at` only on real dividend-content changes.
- Impact: Stock URLs use `last_modified` from `/api/stocks/seo-index` (now max `content_updated_at`); month URLs use `latestContentUpdate(rows)` (max `content_updated_at`, ignoring `updated_at`). Both are omitted when null, which is every existing row until it changes. The month page "資料維護日" label still uses `updated_at` and is unchanged.
- Validation: `bun test tests/` (41 passed); `next build` + `next start` against the mock backend: stock URLs carry lastmod from `last_modified`, month URLs without `content_updated_at` carry none.

## 2026-11-30 — Crawlable Discovery Links, Stock Index, Sitemap lastmod

- Status: done (pending frontend deploy)
- Priority: high
- Area: SEO Discovery, Internal Linking, Sitemap
- Files:

  - components/HomeDiscoveryLinks.js
  - components/CalendarClient.js
  - app/page.js
  - app/stock/page.js
  - lib/seoLinks.mjs
  - tests/seoLinks.test.mjs
  - components/stock/StockHistoryTable.js
  - middleware.js
  - app/sitemap.js
  - components/Footer.js
  - scripts/check-production-seo.mjs
  - app/stock/[id]/page.js
  - ROADMAP.md
- Why: GSC (2026-11-30 export) shows 1,354 indexed vs 588 "Discovered – currently not indexed" with no crawl ever recorded, including all 27 month pages, `/ex-dividend`, both rankings, `/screener`, `/stock/0050` and `/stock/0056`. Crawl stats: ~24 requests/day, 99.3% refresh vs 0.7% discovery. The homepage still exposed zero `/stock/` hrefs in SSR HTML. Backend `last_modified` (max of `dividends.updated_at` / `stock_info.updated_at`) is bumped by daily price sync and fill checks, so 1,866 of 1,938 stock URLs and even 2024 month pages carried yesterday's lastmod.
- Impact: Homepage SSR now renders `HomeDiscoveryLinks` (passed as `children` into the client calendar): previous/current/next two month pages, rankings, screener, `/stock`, and up to 48 stocks from the already-fetched month dividends (upcoming pay dates first). New `/stock` lists the same backend eligibility inventory as the sitemap, grouped by code format (stock by thousand range, ETF, bond ETF, other); `noindex` if the inventory is unavailable; `force-dynamic` so a build without backend access cannot cache a noindex page. Stock history ex-dates link to `/ex-dividend/YYYY-MM` inside the month window (user-visible change: previously opened the homepage calendar on that date); pay-date and out-of-window `/?date=` links get `rel="nofollow"`. `middleware.js` 308-redirects lowercase stock codes to uppercase; the redirect host is whitelisted (`ugoodly.com`/`www`/localhost), anything else falls back to `https://ugoodly.com`. Sitemap drops `lastmod` for stock and month URLs and adds `/stock`. Production smoke now checks homepage/stock-index links, history month links, and the lowercase 308 instead of lastmod counts. `/stock/[id]` now sets `dynamic = "force-static"`: without `generateStaticParams`, Next 14.1 rendered it dynamically on every request (`no-store`, ~0.9 s TTFB in production) so `revalidate = 3600` never applied; a `dynamic = "error"` build confirmed the page uses no dynamic APIs. Because stock pages are now cached, the middleware returns a real 404 for codes not matching `^[0-9][0-9A-Z]{3,7}$` (all 1,938 live sitemap codes match) so scanner URLs neither hit the backend nor add ISR entries; a well-formed but unknown code still renders 200 + `noindex` (streamed under `app/loading.js`) and that page is cached for up to an hour.
- Validation: `bun test tests/` (40 passed); `next build` passed; `next start` against a local mock backend confirmed homepage month/stock/`/stock` links, `/stock` 200 + `index, follow` + self canonical, history month links and nofollow, sitemap with `/stock` and no `<lastmod>`, lowercase → 308 (absolute `https://ugoodly.com/...` with Caddy-style headers; spoofed `Host`/`X-Forwarded-Host` fall back to `https://ugoodly.com`), `/stock/0056` 200. With a 1,933-stock mock, `/stock` is 495 KB raw (1.33 MB before moving link classes onto the `<ul>`). `/stock/[id]` builds as ○, first request `x-nextjs-cache: MISS` then `HIT` (`s-maxage=3600, stale-while-revalidate`, ~6 ms); with the backend down an uncached stock returns 500 and is not cached, cached stocks keep serving, and recovery re-renders `index, follow`.
- Decisions: Redirect lives in middleware because `permanentRedirect()` inside the page streams as 200 + meta refresh under `app/loading.js` (same reason `/ranking/fill-rate` returns 200). Matcher is `/stock/:path*` because `/stock/:id` compiled to a regex that only matched `/stock` in Next 14.1. Relative `Location` is rejected by the Next 14 middleware adapter (500).
- Next: After deploy, request indexing in GSC for `/stock`, current/next month pages, rankings. Backend: add a dividend-data-changed timestamp (needs migration) before restoring lastmod. `www.ugoodly.com` → apex 301 is prepared in the infra repo `caddy/Caddyfile` (separate deploy). Stock pages now serve cached HTML for up to an hour after a data change (plus stale-while-revalidate).

## 2026-11-25 — Monthly Ex-Dividend Browse Pages

- Status: done (pending backend deploy)
- Priority: medium
- Area: SEO Discovery, Internal Linking, Editorial Pages
- Files:

  - app/ex-dividend/page.js
  - app/ex-dividend/[month]/page.js
  - lib/exDividendMonths.mjs
  - lib/exDividendData.js
  - tests/exDividendMonths.test.mjs
  - app/sitemap.js
  - components/Footer.js
  - components/SeoContent.js
  - scripts/check-production-seo.mjs
- Why: Google confirmed stock pages are indexed but the homepage passes no crawlable links to them: calendar/list stocks are buttons opening a modal, and the grid/list view renders only after hydration. A separate server-rendered browse surface adds crawl paths without changing the interactive homepage.
- Impact: `/ex-dividend` lists the Taipei-time month window (24 months back, 3 forward). `/ex-dividend/YYYY-MM` groups that month's events by ex-date (distinct from the pay-date-first homepage) with a summary, top event yields (≤15% review threshold), plain links to every listed `/stock/[id]`, and prev/next month links. Empty months are `noindex, follow`; malformed or out-of-window months render not-found (soft 404 with noindex, same as stock pages under the root `loading.js`). Upstream failure throws instead of caching an empty indexable page. Sitemap adds `/ex-dividend` plus only non-empty months, with lastmod from the newest `updated_at`; stock eligibility and stock sitemap selection are unchanged. Footer and homepage guide link to `/ex-dividend`. Smoke script now counts lastmod only inside stock URL blocks.
- Validation: `node --test tests/*.test.mjs` (33 passed); `next build` passed; `next start` against a local mock backend confirmed 200 + `index, follow` + self canonical on a populated month, `noindex, follow` on an empty month, not-found metadata for `2026-1`/`abc`/out-of-window months, plain stock links, month links, and sitemap entries.
- Next: Deploy backend `/api/dividends/by-ex-month` first. After deploy, browser-check layout on mobile and request indexing for `/ex-dividend` in GSC. Optional: link stock-page ex-dates to their month page; fix `/*?*date=` robots rule also matching `ex_date=`.

## 2026-09-17 — Post-launch Correctness v2

- Status: done
- Priority: high
- Area: Calculator Semantics, Data Freshness, Fill Samples, Structured Data, Regression Monitoring
- Files:

  - app/stock/[id]/page.js
  - app/knowledge/page.js
  - app/knowledge/stock-split-dividend-yield/page.js
  - app/sitemap.js
  - components/DividendCalculator.js
  - components/screener/ScreenerClient.js
  - lib/dividendPresentation.mjs
  - tests/dividendPresentation.test.mjs
  - scripts/check-production-seo.mjs
  - .github/workflows/production-seo-smoke.yml
  - ROADMAP.md
- Why: Quarterly distributions could be read as annual calculator income, screener fill rates lacked samples, quote and dividend-maintenance dates were conflated, and stock pages repeated application markup. Prior SSR/index incidents also needed an executable production guard.
- Impact: Non-annual calculators label one distribution explicitly; screener fill rates show success/evaluated plus low-coverage disclosure; stock and screener views separate quote and dividend timestamps. Stock pages now describe their visible history as `Dataset`, omit meta keywords, and retain breadcrumbs. The first original corporate-action article is published. A daily/manual smoke workflow checks SSR size, index/noindex differentiation, sitemap/lastmod consistency, and contextual links without changing eligibility rules.
- Validation: `bun test` (24 passed, including a caller/component prop-contract guard for `isHistoricalEvent`); production smoke passed against 1,894 stock URLs / 1,894 lastmod entries, 136,095-byte 5904 SSR, 18 related links, deep `index` and thin `noindex`. Next build unavailable because dependencies are not installed locally.
- Next: Owner browser-checks 00878 calculator wording, fill-sample wrapping, both freshness labels, and the new article; remaining editorial articles and listing-identity work stay on the roadmap.

## 2026-09-11 — Related Research Link Groups and About Page

- Status: done
- Priority: high
- Area: SEO Internal Links, E-E-A-T, Stock Research
- Files:

  - components/stock/RelatedStocks.js
  - lib/relatedStocks.mjs
  - tests/relatedStocks.test.mjs
  - app/stock/[id]/page.js
  - app/about/page.js
  - app/sitemap.js
  - components/Footer.js
  - DEVELOPMENT_LOG.md
- Why: Stock pages linked to zero other stock pages (the backend never populated industry data, so the same-industry section always rendered nothing), and `/about` returned 404, leaving the methodology page without its "who operates this" counterpart.
- Impact: Stock pages render up to three labelled groups from backend `related_groups` — same industry, nearby ex-date, similar current-year announced yield — with date/yield context on each link. When the backend has not yet deployed the field, the section falls back to legacy `related_stocks`. New brand-level `/about` (tools, sources, editorial principles, contact/corrections) mirrors `/methodology`, carries `AboutPage` structured data, and is listed in the sitemap; the footer now links both `/about` and `/methodology` site-wide.
- Validation: `bun test ./tests` (21 passed, including new related-section helper tests); changed JSX files transpile with Bun; `git diff --check`. Next.js build and browser verification remain deferred because Node is unavailable in this workspace.
- Next: Deploy after the backend and its first industry sync, then verify stock-to-stock link counts on `/stock/5904`, `/stock/2548`, `/stock/00900` and that `/about` returns 200.

## 2026-09-11 — Stock SSR Upstream Failure Visibility

- Status: done
- Priority: critical
- Area: Stock SSR, SEO Failure Handling
- Files:

  - app/stock/[id]/page.js
- Why: A backend stock-detail failure was collapsed into the same null result as a legitimate 404, allowing infrastructure fallback behavior to expose a soft-200 loading shell instead of an observable server error.
- Impact: Only a real backend 404 is treated as a missing stock. Network errors and non-404 upstream responses now propagate as SSR failures, preserving monitoring visibility and preventing an empty calendar shell from masquerading as a valid stock page.
- Validation: Frontend helper tests and `git diff --check` passed; production SSR recovery requires backend-first deployment of the timestamp normalization fix.

## 2026-09-10 — Stock Index Quality and Research Architecture

- Status: done
- Priority: high
- Area: SEO, Indexing, Stock Research
- Files:

  - app/sitemap.js
  - app/stock/[id]/page.js
  - app/methodology/page.js
  - components/stock/RelatedStocks.js
  - ROADMAP.md
  - DEVELOPMENT_LOG.md
- Why: Every stock row was previously advertised to Search regardless of research depth, with no trusted modification time or stock-to-stock discovery path.
- Impact: Stock pages now consume one backend eligibility decision. Low-depth pages remain accessible but use `noindex, follow`; the sitemap includes only eligible pages with source-derived `lastModified`; eligible same-industry research pages link to each other; visitors can inspect sources and calculation limits on `/methodology`.
- Validation: Frontend helper tests and static route/import inspection completed. Runtime/browser verification remains deferred to deployment.
- Next: Deploy backend before frontend, run the production audit command, and review the actual retained/excluded distribution before changing thresholds.

## 2026-09-10 – Split-Adjusted Calculator and Portfolio

- Status: done
- Priority: critical
- Area: Stock Calculator, Portfolio, Corporate-Action Compatibility
- Files:

  - app/stock/[id]/page.js
  - components/DividendCalculator.js
  - components/PortfolioModal.js
  - components/stock/StockSeoArticle.js
  - lib/portfolioMetrics.mjs
  - tests/portfolioMetrics.test.mjs
  - ROADMAP.md
  - DEVELOPMENT_LOG.md
- Why: A historical pre-split dividend could still be multiplied by a current post-split price or share count, recreating the abnormal yield and overstating expected cash flow.
- Impact: Calculator and Portfolio consume `adjusted_cash_dividend`. The calculator discloses original event cash, the cumulative share-basis factor, and the converted current-basis amount. Missing additive backend fields fail closed instead of falling back to raw cash. The meaningless average of historical per-share dividends across changing share bases was removed, and metadata no longer promises a raw-dividend/latest-price calculation.
- Validation: All 18 frontend helper tests passed with Bun, including focused Portfolio split and deployment-skew cases. Static calculator/Portfolio/SEO inspection and diff checks completed; production build remains unavailable because frontend dependencies are not installed.
- Next: Deploy backend before frontend, then verify 5904 shows 2.55 per current-basis share, 2,550 for 1,000 shares, and the same amount in Portfolio.

## 2026-09-07 – Deployment-Skew and Past-Event Calculator Guard

- Status: done
- Priority: critical
- Area: Screener, Yield Ranking, Stock Calculator, Date Semantics
- Files:

  - components/screener/ScreenerClient.js
  - components/ranking/RankingPage.js
  - app/stock/[id]/page.js
  - components/stock/StockSeoArticle.js
  - lib/screenerYield.mjs
  - lib/stockMetadata.mjs
  - tests/screenerYield.test.mjs
  - tests/stockMetadata.test.mjs
  - ROADMAP.md
  - DEVELOPMENT_LOG.md
- Why: Production served the updated frontend against an older screener contract, so missing quality fields were interpreted as valid and stale latest-price yields led the table. A completed historical dividend was also being multiplied by the user's current share count despite possible split, reduction, or holding-period differences.
- Impact: Payloads without the canonical quality status display `待更新` and cannot enter yield filters or rankings. Review-required values remain visible but non-rankable. The stock page uses the Taipei market date, completed events use historical wording, and current-holdings calculations fail closed until a compatible share-basis amount is available.
- Validation: Focused helper tests added; static path/wording inspection and `git diff --check` completed. Node/browser runtime validation remains deferred because Node/npm are unavailable in this workspace.
- Next: Owner should redeploy or reconnect the production backend, then verify 5904 in the screener and both future/past stock-event states.

## 2026-09-04 – Screener Yield Quality Guard

- Status: done
- Priority: critical
- Area: Screener, Yield Ranking, Financial Semantics
- Files:

  - components/screener/ScreenerClient.js
  - components/ranking/RankingPage.js
  - components/StockModal.js
  - components/SeoContent.js
  - components/stock/StockSeoArticle.js
  - app/screener/page.js
  - app/ranking/high-yield/page.js
  - app/stock/[id]/page.js
  - lib/yieldMetrics.mjs
  - tests/yieldMetrics.test.mjs
  - ROADMAP.md
  - DEVELOPMENT_LOG.md
- Why: Post-event stock splits could make a dividend expressed on the old per-share basis appear abnormally large against the latest split-adjusted price and dominate the first screen.
- Impact: Screener, ranking, stock page, stock modal, and SEO copy now describe or use event-aligned yield. Values marked `review_required` remain disclosed as `待複核` in the screener but do not lead yield sorting, satisfy yield filters, or enter the public high-yield ranking. The ranking exposes aligned-event coverage instead of presenting latest price as the denominator; the investment calculator deliberately continues using the editable current/cost price as a user scenario.
- Validation: Static handling/wording inspection, stale-formula search, frontend test/build checks where available, and diff checks.
- Next: Owner will validate ordinary, split-affected, incomplete-reference, and review-required rows in the deployed UI.

## 2026-08-20 – Screener Next Pay Date and Ranking Visibility

- Status: done
- Priority: high
- Area: Screener, Rankings, SEO Surface
- Files:

  - components/screener/ScreenerClient.js
  - app/screener/page.js
  - components/Footer.js
  - app/ranking/fill-rate/page.js
  - app/sitemap.js
  - ROADMAP.md
  - DEVELOPMENT_LOG.md
- Why: Users need the next formally announced cash payment date in the Screener, while current historical fill-data maturity is not sufficient to support a public market-wide fill-rate ranking.
- Impact: Screener adds a compact sortable next-pay-date column with null shown as `—`. Public fill-rate ranking links and sitemap exposure are removed, and direct requests return 404; the shared fill-rate Ranking implementation, Screener fill research, and Stock fill research remain intact.
- Validation: Static column/sorting/import, internal-link, wording, sitemap, and diff inspections passed. Runtime/browser validation is deferred to Owner as requested.
- Next: Owner will verify date states/sorting, both remaining ranking pages, sitemap output, and the direct fill-rate route.

## 2026-08-20 – Portfolio Partial-Coverage Aggregate Labels

- Status: done
- Priority: high
- Area: Portfolio, Financial Semantics, Data States
- Files:

  - components/PortfolioModal.js
  - ROADMAP.md
  - DEVELOPMENT_LOG.md
- Why: When unavailable positions were excluded, cost and weighted-yield labels could still be read as full-watchlist aggregates even though their denominator covered only included positions.
- Impact: Full-coverage wording remains unchanged. Partial totals now use `已納入試算領息`, `已納入試算成本`, and `已納入部位殖利率`, while the existing disclosure separately counts load failures and positions without usable dividend data.
- Validation: Static component inspection, stale wording search, and `git diff --check` passed. Frontend runtime/browser validation is deferred to Owner as requested.
- Next: Owner will verify full-coverage and mixed excluded-position states in the Portfolio modal and page.

## 2026-08-20 – Ranking Upstream State Correctness

- Status: done
- Priority: high
- Area: SSR Rankings, Error Semantics
- Files:

  - lib/screenerData.js
  - lib/screenerData.mjs
  - components/ranking/RankingPage.js
  - app/ranking/*/page.js
  - app/screener/page.js
  - tests/screenerData.test.mjs
  - ROADMAP.md
- Why: The shared fetch helper returned an empty array for both successful zero-row responses and upstream failures, causing temporary outages to appear as normal empty ranking pages.
- Impact: Fetch results now carry explicit success/failure state. Rankings and the screener distinguish unavailable upstream data from legitimate empty results, and historical frequency labels include the latest complete basis year.
- Verification: Focused fetch-helper cases cover successful empty, non-200, and thrown network responses; static route/import and error-copy review passed. Owner will perform frontend runtime/browser validation.

## 2026-08-20 – Portfolio Data State and Analytics Correctness

- Status: done
- Priority: critical
- Area: Portfolio, Financial Semantics, Analytics
- Files:

  - components/PortfolioModal.js
  - components/CalendarClient.js
  - components/portfolio/PortfolioWorkspace.js
  - components/stock/StockWatchlistActions.js
  - lib/portfolioMetrics.mjs
  - tests/portfolioMetrics.test.mjs
  - ROADMAP.md
- Why: Failed detail requests and valid responses without usable dividend history could both appear as a zero-dollar current-year position, while navigation intent and actual Portfolio views shared one GA4 event name.
- Impact: Positions now carry explicit current-year, estimate, no-data, load-failed, and loading states. Only usable current-year/estimate rows enter totals, exclusions are disclosed, and unavailable rows show inline reasons instead of `$0`. Analytics now uses `portfolio_cta_click` for intent and `portfolio_view` for a rendered modal/page.
- Verification: Pure helper coverage includes all four durable states and mixed totals; stale analytics event search and static diff review passed. Owner will perform frontend runtime/browser validation.

## 2026-08-20 – Canonical Fill Status Consumption

- Status: done
- Priority: critical
- Area: Data Correctness, Stock Research
- Files:

  - components/stock/StockHistoryTable.js
  - lib/fillStatus.mjs
  - tests/fillStatus.test.mjs
  - ROADMAP.md
- Why: A null `days_to_fill` could represent either active observation or a never-calculated event, so the frontend could not infer the state safely.
- Impact: Stock history now maps the backend `fill_status` contract directly and displays filled, over-window unfilled, observing, pending calculation, and future/not-applicable states without guessing core state.
- Verification: Pure helper cases cover the canonical matrix; Owner will perform frontend runtime/browser validation.

## 2026-08-20 – Phases 2–3 Rankings and Historical Fill Research

- Status: done
- Priority: high
- Area: SEO Acquisition, Research UX, Data Transparency
- Files:

  - app/ranking/fill-rate/page.js
  - app/ranking/consecutive-dividend/page.js
  - app/ranking/high-yield/page.js
  - components/ranking/RankingPage.js
  - components/stock/StockFillSummary.js
  - lib/screenerData.js
  - app/sitemap.js
- Why: Canonical metrics were available but users had no transparent evergreen comparison pages or stock-level view of fill sample coverage.
- Impact: Three SSR ranking pages now expose methodology, sample context, maintenance date, canonical metadata, internal links, and a focused landing event. Stock detail adds historical fill success, successful-event average days, evaluated/total coverage, unresolved counts, and a four-state legend while keeping event history as the drill-down truth.
- Decision: Fill rankings require at least 5 evaluated events. This conservative threshold must be checked against the production distribution because this workspace has no production database. A separate fill dashboard was not added because ranking + stock summary + event table cover the approved exploration path without duplication.
- Verification: Static route, sitemap, wording, and `git diff --check` inspections passed. Node tests, lint/build, and browser state-matrix checks remain unavailable locally.
- Next: Validate production sample distribution and run the frontend runtime suite in a Node/browser-enabled deployment or CI environment.

## 2026-08-20 – Phase 1 Watchlist-to-Portfolio Journey

- Status: done
- Priority: high
- Area: Product Journey, Local Data, Accessibility
- Files:

  - app/portfolio/page.js
  - app/stock/[id]/page.js
  - components/PortfolioModal.js
  - components/portfolio/PortfolioWorkspace.js
  - components/stock/StockWatchlistActions.js
  - hooks/useWatchlist.js
  - lib/portfolioMetrics.mjs
  - tests/portfolioMetrics.test.mjs
- Why: Portfolio was only a homepage modal, while stock pages could not activate the shared local watchlist or deep-link users into their personalized workspace.
- Impact: Stock pages now add/remove the same device-local watchlist and reveal a Portfolio CTA after activation. `/portfolio` is a noindex workspace with hydration and storage-failure states. Modal and page share one content/data implementation and pure metric helpers, preserving backup/import/share/calendar subscription behavior and accessible cash-flow alternatives.
- Verification: `git diff --check` and route/import regression searches passed. Node tests, lint, build, and browser checks remain unavailable on this machine because Node/npm are not installed.
- Next: Phase 2 adds a small set of transparent SSR research rankings from canonical screener metrics.

## 2026-08-20 – Phase 0 Metric and Correctness Foundation

- Status: done
- Priority: critical
- Area: Data Correctness, SEO, Calendar Semantics
- Files:

  - ROADMAP.md
  - lib/stockMetadata.mjs
  - app/sitemap.js
  - app/stock/[id]/page.js
  - components/UpcomingFocus.js
  - components/stock/StockHistoryTable.js
  - components/stock/StockSeoArticle.js
  - components/screener/ScreenerClient.js
  - README.md
- Why: Event-level yield, current-year announced yield, portfolio estimates, update timestamps, and pay/ex-date concepts were not consistently distinguished across product and SEO surfaces.
- Impact: Frontend wording now follows the canonical metric contract, stock metadata only claims a year supported by event data, manufactured sitemap freshness is removed, upcoming last-buy dates consume the backend trading calendar with fallback disclosure, and the homepage is explicitly pay-date-first. The history table no longer adds event yields into an invalid annual yield.
- Verification: Static regression searches and `git diff --check` passed. The added Node metadata tests, lint, and build could not run because Node/npm are unavailable in this workspace.
- Next: Phase 1 productizes the local watchlist and portfolio as a deep-linkable workspace.

## 2026-07-17 – Collapsible Mobile Agenda Dates

- Status: done
- Priority: high
- Area: UX/UI, Mobile, Accessibility
- Files:

  - components/AgendaList.js
  - DEVELOPMENT_LOG.md
  - task.md
  - ../ugoodly_ux_optimization_execution.md
- Why: Mobile agenda dates rendered every stock row at once, making data-heavy months unnecessarily long and difficult to scan.
- Impact: Agenda view now starts with compact date summaries and allows one date at a time to expand. Date headers retain the existing current-date auto-positioning, expose accessible disclosure state, and provide touch-sized keyboard-operable controls.
- Next: Run lint and production build in a Node-enabled environment, then verify expansion, month changes, filters, keyboard operation, and current-date positioning at 375px and 768px.


## 2026-07-17 – Compact Homepage and External Ad Rail

- Status: done
- Priority: high
- Area: UX/UI, Responsive Layout, Discoverability
- Files:

  - components/CalendarClient.js
  - components/CalendarSummary.js
  - components/FilterBar.js
  - DEVELOPMENT_LOG.md
  - task.md
  - ../ugoodly_ux_optimization_execution.md
- Why: The stacked workspace, upcoming strip, and centered ad delayed the calendar, while calendar subscription was difficult to discover inside the watchlist flow.
- Impact: The homepage workspace is more compact, duplicate month/count cards are removed, calendar subscription is available from the first-level toolbar, and the ad placeholder no longer interrupts the primary flow. At 1920px and wider, a fixed 300×250 placeholder uses the unused space outside the unchanged centered 1280px main content; narrower layouts show the 728×90 placeholder after the calendar.
- Next: Run lint and production build in a Node-enabled environment, then verify 375px, 768px, 1440px, and 1920px layouts plus clipboard and keyboard flows.


## 2026-07-17 – Center Mobile Watchlist Menu

- Status: done
- Priority: high
- Area: UX/UI, Mobile, Accessibility
- Files:

  - components/FilterBar.js
  - DEVELOPMENT_LOG.md
  - task.md
- Why: The watchlist filter menu was anchored to the right-aligned toolbar button on mobile, placing the panel off-center and making the interaction feel visually unbalanced.
- Impact: On small screens, the watchlist menu now opens in the center of the viewport with a subdued backdrop, an explicit close control, safe viewport bounds, and 44px filter/action targets. Desktop retains the existing button-anchored popover behavior.
- Next: Verify at 375px, mobile landscape, and the 640px breakpoint in a browser-enabled environment.


## 2026-07-16 – Workspace-First Homepage Content

- Status: done
- Priority: high
- Area: UX/UI, Content, SEO
- Files:

  - app/disclaimer/page.js
  - app/knowledge/page.js
  - app/layout.js
  - app/page.js
  - app/privacy/page.js
  - app/screener/page.js
  - components/AdUnit.js
  - components/SeoContent.js
  - components/screener/ScreenerClient.js
  - DEVELOPMENT_LOG.md
  - task.md
- Why: The homepage should prioritize recurring calendar and portfolio tasks while keeping detailed educational content reachable, and product language should describe data conditions without implying endorsement.
- Impact: The long homepage SEO article is replaced by a compact task summary, topic links to the existing knowledge page, and a short data/estimate note. Decorative English labels are localized, and endorsement-style wording in metadata and screener presets is replaced with neutral condition-based language. Existing visual direction, emoji, uGoodly Cat, ad placement, routes, and data behavior are unchanged.
- Next: Validate the homepage summary and knowledge anchor navigation at 375px and desktop widths, then monitor search performance after deployment.


## 2026-07-15 – Brand Dachshund Loading Restoration

- Status: done
- Priority: high
- Area: UX/UI, Brand, Accessibility
- Files:

  - components/Loading.js
  - components/Loading.module.css
  - DEVELOPMENT_LOG.md
  - task.md
- Why: The dachshund loading animation is a deliberate product highlight and should remain part of uGoodly's brand experience.
- Impact: Full-page and localized loading states again show the dachshund, without the previous `cm` measurement text. Compact contexts use a scaled version, and reduced-motion users receive a static dog.
- Next: Verify the full and compact variants visually in a Node-enabled browser environment.


## 2026-07-15 – P1 Calendar Utility and Retention UX

- Status: done
- Priority: high
- Area: UX/UI, Accessibility
- Files:

  - components/AgendaList.js
  - components/CalendarClient.js
  - components/CalendarSubscribeGuide.js
  - components/PortfolioModal.js
  - components/WatchlistModal.js
  - lib/calendarSubscribe.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: Users needed faster access to current events, clearer calendar-subscription steps, a timely local-data backup reminder, and a non-visual equivalent for the monthly cash-flow chart.
- Impact: Non-current months now offer a return-to-today action; mobile Agenda view locates the next relevant current-month date; both subscription entry points show the same dismissible Google/Apple guide; customized portfolios can show a one-time backup reminder; and the cash-flow chart exposes an accessible summary and 12-month table. APIs, routes, ad placement, and P2 discussion items are unchanged.
- Next: Run lint and production build in a Node-enabled environment, then verify 375px/768px layouts, keyboard and screen-reader flows, reduced motion, clipboard fallback, and unavailable localStorage behavior.


## 2026-06-11 – Calendar Month Controls Relocation
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - components/CalendarClient.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: The homepage month switcher lived in the top workspace panel, which separated the control from the calendar grid it affects.
- Impact: Month navigation now sits directly above the calendar grid in a compact calendar toolbar, with visible entry count and active filter summary nearby. Query state, router behavior, data fetching, modal behavior, and API contracts are unchanged.
- Next: Manually review desktop and mobile homepage to confirm month switching feels more direct and the calendar remains prominent.


## 2026-06-11 – Stock Detail Primer Style Unification
- Status: done
- Priority: high
- Area: UX/UI
- Files:
  - app/stock/[id]/page.js
  - components/DividendCalculator.js
  - components/DividendChart.js
  - UI_DESIGN_GUIDE.md
  - task.md
  - DEVELOPMENT_LOG.md
- Why: The stock detail page still combined too many visual color systems across the summary, dividend panel, calculator, chart, and table. The requested direction was to use GitHub-like design as the template.
- Impact: Stock detail page colors are now unified around white canvas, slate subtle surfaces, slate borders, muted text, and blue reserved for links, focus states, and selected controls. Broad emerald/amber surfaces and decorative gradient/accent treatments were removed from the stock detail page. API calls, metadata, JSON-LD, calculator math, chart data processing, and date links are unchanged.
- Next: Manually review /stock/00929 and /stock/2330 to confirm the page now feels unified and Primer-like without losing financial readability.


## 2026-06-10 – Primer Style Table Palette
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - app/stock/[id]/page.js
  - UI_DESIGN_GUIDE.md
  - task.md
  - DEVELOPMENT_LOG.md
- Why: The previous stock history table still had too many color elements, including navy, warm tint, green emphasis, amber badges, and blue links in the same surface.
- Impact: The history table now follows a GitHub Primer-like palette with white canvas, slate subtle headers and group cells, slate borders, muted text, and blue reserved for links. Table grouping, row spans, date links, API calls, metadata, and JSON-LD are unchanged.
- Next: Manually review /stock/00929 and /stock/2330 to confirm the table now feels calmer and more GitHub-like.


## 2026-06-10 – Stock History Table Palette Refinement
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - app/stock/[id]/page.js
  - UI_DESIGN_GUIDE.md
  - task.md
  - DEVELOPMENT_LOG.md
- Why: The stock history table palette overused emerald and felt visually noisy compared with higher-quality financial data interfaces.
- Impact: The history table now uses a neutral/navy financial data palette: dark header, warm white section framing, neutral numeric cells, muted amber yield chips, and reduced green emphasis. Data rendering, links, API calls, metadata, JSON-LD, and table grouping logic are unchanged.
- Next: Manually review /stock/00929 and /stock/2330 to confirm the table feels more premium and remains readable on mobile.


## 2026-06-10 – Dividend Report Card Polish
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - app/stock/[id]/page.js
  - components/DividendCalculator.js
  - components/DividendChart.js
  - UI_DESIGN_GUIDE.md
  - task.md
  - DEVELOPMENT_LOG.md
- Why: The stock detail page was well categorized but still felt visually pale, with limited identity and weak date-sequence storytelling for dividend events.
- Impact: Stock detail pages now use a thin report identity strip, a three-metric summary for price/dividend/yield, an ex-date to pay-date timeline, subtle calculator/chart module accents, and stronger history table hierarchy. API calls, metadata, JSON-LD, calculator math, chart processing, and date links are unchanged.
- Next: Manually review /stock/00929 and one non-ETF stock on desktop and mobile to confirm the added identity improves clarity without becoming decorative.


## 2026-06-01 – Modal Data Utility Visual Alignment
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - components/StockModal.js
  - components/DividendModal.js
  - components/WatchlistModal.js
  - components/YieldListModal.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: Modal surfaces still used heavier gradients, shadows, rounded cards, and list styling that no longer matched the homepage dashboard and stock report visual direction.
- Impact: Stock, dividend-date, watchlist, and high-yield modals now use quieter data-utility styling: white headers, thin borders, lower-radius panels, ticker-like rows, restrained metric cards, and reduced decorative color. Modal props, fetch behavior, sorting, watchlist actions, date navigation, calendar export actions, and scroll-lock behavior are unchanged.
- Next: Manually review each modal on desktop and mobile, especially nested stock-to-date modal navigation and high-yield sorting.


## 2026-06-01 – Stock Detail Report Visual Direction
- Status: done
- Priority: high
- Area: UX/UI
- Files:
  - app/stock/[id]/page.js
  - components/DividendCalculator.js
  - components/DividendChart.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: The stock detail page still carried a generic AI-styled visual language, including a dark decorative header, isolated card stack, stronger shadows, and uneven density compared with the new homepage dashboard direction.
- Impact: Stock detail pages now use a calmer financial report layout with a white ticker header, compact key metrics, a denser latest-dividend panel, report-style calculator/chart cards, and cleaner history table framing. Metadata, JSON-LD, API calls, calculator math, chart data processing, and calendar back-links are unchanged.
- Next: Manually review /stock/00929 on desktop and mobile, then align modal surfaces with the same data-utility language in a later pass.


## 2026-06-01 – Homepage Dashboard Visual Direction
- Status: done
- Priority: high
- Area: UX/UI
- Files:
  - UI_DESIGN_GUIDE.md
  - components/CalendarClient.js
  - components/FilterBar.js
  - components/CalendarGrid.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: The homepage still read like a generic AI-generated landing layout, with excessive hero language, decorative labels, rounded cards, shadows, and inconsistent financial-tool hierarchy.
- Impact: Added a reference-driven UI guide and converted the homepage first viewport into a compact financial dashboard workspace. Search, month navigation, filter state, entries, watchlist count, and calendar cells now use denser data-utility styling. API calls, query state, router behavior, modal flow, and data contracts are unchanged.
- Next: Manually review desktop and mobile homepage layouts, then apply the same reference-driven report language to stock detail and modal surfaces in a later pass.


## 2026-05-28 – Stock Page Compact Visual Pass
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - app/stock/[id]/page.js
  - components/DividendCalculator.js
  - components/DividendChart.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: The stock detail page still felt too white and vertically long on mobile because the header, calculator, chart, and dividend panels had similar visual weight and generous spacing.
- Impact: The stock detail page now has a darker financial-tool header, tighter mobile spacing, more compact metric panels, a calculator aligned to the slate/emerald visual language, and a shorter mobile chart area. API requests, metadata, JSON-LD, links, calculator math, chart data processing, and route behavior are unchanged.
- Next: Manually review /stock/00929 on mobile and desktop to confirm the page feels denser without losing readability.


## 2026-05-28 – Static Pages Visual Alignment
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - app/disclaimer/page.js
  - app/knowledge/page.js
  - app/privacy/page.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: The legal, privacy, and knowledge pages still used slightly softer standalone card styling and did not fully match the homepage and stock page's professional minimal utility style.
- Impact: Static informational pages now use consistent white surfaces, thin slate borders, restrained shadows, smaller heading scale, and tighter card language. Metadata, structured data, links, and page content are unchanged.
- Next: Manually review `/disclaimer`, `/privacy`, and `/knowledge` on mobile and desktop to confirm readability and spacing.

## 2026-05-28 – Stock Page Visual Alignment
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - app/stock/[id]/page.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: The stock detail page still used a heavier blue gradient header and larger rounded cards, which no longer matched the homepage's more professional minimal financial-tool direction.
- Impact: The stock detail page now uses a calmer white header, thinner borders, lighter metric cards, smaller radii, tighter content spacing, and a more consistent history table container. Metadata, API requests, JSON-LD, links back to the calendar, chart/calculator wiring, and data contracts are unchanged.
- Next: Manually compare `/stock/2330` and `/stock/0050` on desktop and mobile to confirm the page still feels clear and sufficiently branded.

## 2026-05-28 – Nested Modal Scroll Lock Fix
- Status: done
- Priority: high
- Area: UX/UI
- Files:
  - components/ModalContainer.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: Opening a dividend-date modal from inside the stock modal could leave `document.body.style.overflow` stuck at `hidden`, because each modal instance restored body scroll independently and one modal could capture `hidden` as its previous state.
- Impact: `ModalContainer` now uses a shared open-modal counter. Body scroll is locked once when the first modal opens and restored only after the final modal closes, so switching from `StockModal` to `DividendModal` no longer leaves the page unscrollable. API paths, router behavior, data flow, and modal props are unchanged.
- Next: Manually verify stock history date clicks for older months, then close the resulting modal and confirm page scrolling is restored.

## 2026-05-28 – Professional Minimal Visual Polish
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - components/CalendarClient.js
  - components/FilterBar.js
  - components/CalendarGrid.js
  - components/SeoContent.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: The homepage still had a landing-page-like visual weight: large hero type, decorative background elements, oversized radii, and heavy shadows that made the financial utility feel less focused than the underlying data workflow.
- Impact: The homepage, filter controls, calendar grid, and SEO content now use a more restrained finance-tool visual language: white surfaces, thinner borders, lighter shadows, smaller radii, tighter section spacing, and calmer labels. Existing API paths, query state, modal behavior, data flow, and dependencies are unchanged.
- Next: Manually compare desktop and mobile screenshots to confirm the interface still feels sufficiently branded while improving scan speed and professionalism.

## 2026-05-28 – Frontend UX Polish Pass
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - components/FilterBar.js
  - components/CalendarGrid.js
  - components/ToastProvider.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: A focused skill-based review found a few remaining small interaction risks: filter popovers could feel cramped on narrow screens, the toast container could overflow on mobile because it combined `w-full` with right offset positioning, and calendar date activation still depended on an outer interactive wrapper around stock buttons.
- Impact: Filter popovers now use viewport-constrained widths and the search clear control uses a proper icon button. Toast placement now uses inset mobile positioning with pointer-event isolation. Calendar date keyboard activation now lives on the visible date button instead of making the whole day cell a nested interactive region. API paths, router behavior, data contracts, modal flow, and dependencies are unchanged.
- Next: Manually verify mobile filter popovers, toast placement, and keyboard activation for dividend dates in a browser.

## 2026-04-20 – Proxy Helper Consolidation
- Status: done
- Priority: medium
- Area: Request Flow
- Files:
  - components/CalendarClient.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: CalendarClient still used local axios proxy calls even though the repo already had a shared proxyGet helper, which left client-side proxy usage inconsistent and kept error/token handling split across patterns.
- Impact: CalendarClient now routes dividend and latest-stock proxy requests through lib/proxy-client.js, reusing the shared proxy path builder and fetch behavior without changing routes, props, cache behavior, or modal flow. task.md now reflects that the helper-consolidation backlog item is complete and that WatchlistModal has no direct request path left to normalize.
- Next: If request flow cleanup continues, evaluate whether StockModal should also migrate off local axios usage without changing its public API.

## 2026-04-20 – Toast Accessibility And Timer Cleanup
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - components/ToastProvider.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: 雖然畫面上已有 toast 提示，但目前缺少清楚的 assistive live-region 語意，且 timeout 沒有集中管理，元件卸載時可能殘留未清理的 timer。
- Impact: `ToastProvider` 現在為 toast 容器補上 `aria-live`，並依 variant 對單筆 toast 使用 `role="status"` 或 `role="alert"`；同時將 timeout 集中到 `Map` 管理，在 toast 移除與 provider 卸載時一併清理。外觀與 `addToast` 使用方式維持不變。`task.md` 也同步將此項標記為完成，剩餘主要 backlog 集中在 request/helper consolidation 與 deferred 的 `CalendarClient` 責任拆分。
- Next: 若後續要進一步補強，可在實機驗證錯誤 toast 與成功 toast 的讀屏行為，並評估是否需要手動關閉按鈕或更細緻的優先級管理。

## 2026-04-20 – Modal Body Scroll Lock
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - components/ModalContainer.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: modal 開啟時背景仍可滾動，尤其在手機或窄視窗下會讓使用者誤滑到底層頁面，造成關閉後位置感混亂。
- Impact: 在共用 `ModalContainer` 加入 body scroll lock 與 cleanup。modal 開啟時會暫存既有 `body` style，鎖住背景捲動，並在有 scrollbar 時補上 `padding-right` 避免畫面跳動；關閉時完整還原。既有 focus trap、Esc 關閉與 modal 內容結構維持不變。`task.md` 也同步將此項標記為完成，並把下一個優先項目推進到 `ToastProvider` live-region cleanup。
- Next: 實機驗證各 modal 在桌機與手機寬度下開啟時背景不再滾動，且關閉後頁面位置與焦點恢復正常，再處理 `ToastProvider` 的 assistive feedback 補強。

## 2026-04-20 – Yield Modal Stale Request Guard
- Status: done
- Priority: high
- Area: UX/UI
- Files:
  - components/YieldListModal.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: `YieldListModal` 在快速切換 threshold、關閉後立即重開時，舊請求有機會晚於新請求返回，覆蓋最新狀態，造成列表與目前門檻不一致。
- Impact: 以 request version guard 保護 `YieldListModal` 的請求結果。當 modal 關閉或新的 threshold 請求發出時，舊請求即使晚回來也不再覆蓋 `dividends`、`error` 或 `loading`；UI、API 介面與排序行為維持不變。`task.md` 也同步將此項標記為完成，並把下一個優先項目推進到 `ModalContainer` scroll lock。
- Next: 實機驗證快速切換殖利率門檻、關閉再重開 modal、以及錯誤情境下的 loading / error / empty state 是否仍正常，再處理 `ModalContainer` 的背景 scroll lock。

## 2026-04-20 – Filter Popover Semantics Cleanup
- Status: done
- Priority: high
- Area: UX/UI
- Files:
  - components/FilterBar.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: `FilterBar` 的自選與殖利率面板原本使用 `role="menu"` / `menuitem`，但實際內容是 toggle、slider 與一般操作按鈕，語意模型不準確，也不利於後續鍵盤與焦點驗證。
- Impact: 將兩個面板改為較符合目前內容的 non-modal dialog/popover 語意，觸發按鈕改用 `aria-haspopup="dialog"`，面板本體改為 `role="dialog"` 並加上 `aria-labelledby`；同時補上 `Escape` 關閉面板，但不改既有外觀、篩選邏輯或資料流。`task.md` 也同步將此項標記為完成，並把下一個優先項目推進到 `YieldListModal` stale-request guard。
- Next: 以實機驗證自選/殖利率面板的開關、Escape 關閉、滑鼠點外關閉，以及 slider / toggle / action button 在新語意下的行為是否正常，再處理 `YieldListModal` 的非同步保護。

## 2026-04-20 – Calendar Grid Keyboard Access
- Status: done
- Priority: high
- Area: UX/UI
- Files:
  - components/CalendarGrid.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: `task.md` 的第一個未完成項目是日曆日期格的鍵盤可操作性；目前日期格只能滑鼠點擊，鍵盤使用者無法可靠地開啟當日股利清單。
- Impact: `CalendarGrid` 的有資料日期格現在可透過 `Tab` 聚焦，並以 `Enter` / `Space` 開啟當日明細；同時保留格內個股按鈕的既有點擊行為，不引入巢狀 button 問題。`task.md` 也同步將此項標記為完成，並把下一個優先項目推進到 `FilterBar` semantics cleanup。
- Next: 以鍵盤實際驗證日期格焦點樣式、`Enter` / `Space` 啟動、以及格內股票按鈕不受影響後，再處理 `FilterBar` 的語意模型修正。

## 2026-04-17 – Task And Log Sync
- Status: done
- Priority: medium
- Area: Documentation
- Files:
  - task.md
  - DEVELOPMENT_LOG.md
- Why: `task.md` 已落後於實際進度，仍停留在早期 tranche 規劃，容易和目前已完成的首頁 UI、query/history 與 metadata 調整產生認知落差。
- Impact: 將 `task.md` 重寫為現況版 backlog，明確區分已完成項目、仍待處理的 accessibility / modal / toast / request-flow 工作，以及延後處理的 `CalendarClient` 責任拆分；同時保留 `DEVELOPMENT_LOG.md` 作為已完成工作時間線。
- Next: 後續若再完成 `CalendarGrid` accessibility、`FilterBar` semantics 或 modal/request 穩定性修正，應同步更新 `task.md` 與對應的 development log 條目。

## 2026-04-01 – Design Reference Adaptation
- Status: done
- Priority: medium
- Area: UX/UI
- Files:
  - components/CalendarClient.js
  - components/FilterBar.js
  - components/CalendarGrid.js
  - components/SeoContent.js
  - DEVELOPMENT_LOG.md
- Why: 目前首頁資訊完整，但視覺層級、卡片節奏與區塊分層較偏功能導向，和新的設計參考相比，主標、搜尋工作區、月曆區與內容區之間的節奏不夠鮮明。
- Impact: 參考 editorial-style 設計後，首頁改為更清楚的 hero 區塊、微標籤、分層資訊卡與更柔和的卡片式月曆；搜尋與篩選工作區、月份導覽與下方 SEO 區塊同步收斂為較一致的圓角卡片與留白節奏；後續再將 Visible Entries / Watchlist 收進月份卡內並提高搜尋、自選與殖利率下拉面板的層級，避免 hero 容器裁切；之後再把月份卡在桌機與手機寬度下收斂為不換行版本，並在手機隱藏日曆前的次要摘要卡，讓月曆更快成為首屏主體。手機版 `Current View` 上半部再改為兩欄配置，讓月份資訊獨占首列，避免與 `Entries` 重疊；日曆每日格子的內距、個股列 padding 與代號/殖利率間距也同步收斂，讓每列能露出更多股票資訊；同時當日曆格子內沒有可用殖利率時，前端以 `--` 顯示，避免看起來像資料漏掉。現有搜尋、月份切換、篩選、modal 與資料流維持不變。
- Next: 以桌機與手機實機檢查新版首頁的間距、sticky 篩選列、搜尋建議下拉、月曆 hover 狀態與 SEO 區塊閱讀節奏是否符合預期。

## 2026-03-31 – Query History Replace Guard
- Status: done
- Priority: high
- Area: UX/UI
- Files:
  - hooks/useCalendarQueryState.js
  - DEVELOPMENT_LOG.md
- Why: 篩選與月份同步雖已改用 `router.replace`，但 hook 仍缺少外部 URL 變更回灌到本地 state 的同步；同時當推導出的 URL 與目前 URL 相同時也會重複觸發 navigation，影響返回與 history 行為的穩定性。
- Impact: 在 `useCalendarQueryState` 抽出統一的 query state parser，讓 `searchParams` 變化時可把月份與 `yield` 狀態同步回本地 state；同時保留 current URL / next URL guard，只有在 query 真正變動時才執行 `router.replace`。既有月份切換、殖利率篩選、`date` 參數清理與資料載入流程維持不變。
- Next: 以人工操作驗證返回鍵、前進鍵、月份切換、殖利率切換與從個股頁跳回日曆的 URL 同步流程。

## 2026-03-23 – Stock Meta Description Hardening
- Status: done
- Priority: high
- Area: SEO
- Files:
  - app/stock/[id]/page.js
  - app/not-found.js
  - TBD
- Why: 外部 SEO 健檢指出多個個股頁出現 meta description 過短或缺失，且在上游資料暫時失敗時更容易被爬蟲放大。
- Impact: `app/stock/[id]/page.js` 在查無資料時回傳完整 fallback metadata（title、description、openGraph、twitter）；新增 `buildStockMetaDescription(...)` 與 `buildStockFallbackDescription(...)` 統一描述文案來源；`getStockData` 改用 `cache(...)` 做 request-level memoization，降低同一請求內 metadata 與頁面重複打 API 的失敗率；`app/not-found.js` 補上 404 頁 metadata。
- Next: 觀察實際搜尋引擎收錄結果與 metadata 長度是否仍有缺口。

## 2026-03-18 – Cache Policy Adjustment
- Status: done
- Priority: medium
- Area: Performance
- Files:
  - lib/cache.js
  - TBD
- Why: 月份與個股視圖在 5 分鐘內常被重複開啟，依舊會頻繁打到 proxy。
- Impact: 將 in-memory cache TTL 自 5 分鐘延長到 10 分鐘，搭配 StockModal 詳細資料快取後，可顯著降低 `/api/dividends` 與 `/api/stock/:code` 的重複請求；代價是若後端在 10 分鐘內更新資料，使用者需重新整理才能即時看到最新值。
- Next: 觀察資料新鮮度與快取命中率，必要時改為更細緻的失效策略。

## 2026-03-18 – Accessibility and Feedback Hardening
- Status: done
- Priority: high
- Area: UX/UI
- Files:
  - TBD
- Why: 建議清單缺乏完整的 combobox 語意，且 axios 錯誤僅寫入 `console.error`，螢幕閱讀器與一般使用者都缺乏明確回饋。
- Impact: 以 `role="combobox"`、`aria-activedescendant`、`aria-live` 等語意補強 FilterBar，並為 Watchlist / High-Yield 控制加入 aria 屬性；同時將資料請求改成可取消的 async 流程並導入 `ToastProvider`，在 403/500 等失敗情境中提供一致訊息，避免 race condition 造成閃爍。
- Next: 補做鍵盤操作與錯誤提示的驗收檢查，確認所有互動元件行為一致。

## 2026-03-18 – Modal UX and Error Handling
- Status: done
- Priority: high
- Area: UX/UI
- Files:
  - app/layout
  - TBD
- Why: 分散式 Modal 缺乏 focus trap、Esc 與 ARIA，且 `alert` / `console.error` 沒有一致提示，錯誤容易被忽略。
- Impact: `ModalContainer` 統一處理焦點循環與遮罩關閉，Dividend、Stock、Watchlist、Yield 皆採用；`ToastProvider` 包在 `app/layout`，讓 Calendar 與 Yield Modal 流程出錯時能顯示一致 toast。
- Next: 持續收斂彈窗與全域提示元件，避免新流程再出現分散實作。

## 2026-03-17 – Calendar Performance and Architecture
- Status: done
- Priority: high
- Area: Architecture
- Files:
  - lib/cache.js
  - useCalendarQueryState
  - FilterBar
  - CalendarGrid
- Why: 月份切換與股票跳轉頻繁觸發 API，造成延遲與後端壓力；巨型 `CalendarClient` 也不利維護，URL 同步與 render 成本過高。
- Impact: 透過 5 分鐘 TTL 的 in-memory cache 與 250 ms debounce 減少重複請求；並將 `useCalendarQueryState`、`FilterBar`、`CalendarGrid` 分離責任，搭配 memoization 降低日曆 render 成本，方便後續擴充。
- Next: 盤點仍集中在 `CalendarClient` 的責任，持續降低元件耦合。

## 2026-03-16 – Security and Data Accuracy
- Status: done
- Priority: high
- Area: Security
- Files:
  - lib/proxy-client.js
  - TBD
- Why: 需要統一的 service token 邊界並防止 proxy 被濫用，同時修正個股頁除息日連結定位錯誤。
- Impact: `/api/proxy` 僅允許 `api/dividends|stocks|stock` 前綴並注入 `X-Service-Token`，`lib/proxy-client.js` 讓前端維持單一出口；個股頁改為直接帶入 `ex_date` 參數，讓日曆定位正確日期；App Router、SSR 初始資料與 UI 主題也完成基礎打底。
- Next: 補齊 proxy 使用面盤點，確保舊呼叫路徑全部收斂到同一安全邊界。

## 2026-03-24 – Architecture README Consolidation
- Status: done
- Priority: medium
- Area: Documentation
- Files:
  - README.md
  - DEVELOPMENT_LOG.md
- Why: 前後端目前已形成固定的 SSR + proxy + service token 架構，但缺少一份能快速回想請求流、安全邊界與部署方式的 repo 級摘要。
- Impact: 新增 `README.md`，明確記錄首頁與個股頁的 SSR 直連路徑、`/api/proxy` 的轉發角色、`SERVICE_TOKEN` 的伺服器邊界，以及目前 `BACKEND_INTERNAL_URL`、`NEXT_PUBLIC_API_URL`、`API_URL` 的分工，降低後續回看專案時的理解成本。
- Next: 若後續將所有 client 請求完全收斂到 `proxyGet`，同步更新 README 中的資料流與環境變數說明。

## 2026-07-14 – Activation and Retention UX
- Status: done
- Priority: high
- Area: Frontend UX
- Files:
  - app/layout.js
  - components/CalendarClient.js
  - components/CalendarSummary.js
  - components/FilterBar.js
  - components/PortfolioModal.js
  - components/WatchlistModal.js
  - hooks/useWatchlist.js
  - lib/calendarSubscribe.js
  - DEVELOPMENT_LOG.md
- Why: 降低新使用者建立自選股的門檻、改善手機日曆可讀性，並把行事曆訂閱與本機資料備份提升為容易找到的留存入口。
- Impact: 修正 OG 圖片尺寸；手機掛載後預設使用清單視圖；空狀態可一鍵加入三檔範例；搜尋建議可直接切換自選；ICS 訂閱共用同一行為；自選股、持股數與成本可用版本化 JSON 匯出及覆蓋匯入。
- Next: T6 已另案完成；目前環境無 Node/npm，需在可用環境補跑 lint、production build 與瀏覽器互動驗證。

## 2026-07-14 – Share Card QR Code
- Status: done
- Priority: medium
- Area: Frontend Sharing
- Files:
  - package.json
  - lib/shareCard.js
  - DEVELOPMENT_LOG.md
- Why: 分享成績單原本只有純文字網址，轉貼到社群後缺少可直接回站的入口。
- Impact: 新增 `qrcode` 1.5.4；分享卡會先產生並載入指向 uGoodly 首頁的 QR code，再繪製完整 Canvas，讓 Web Share 與下載 PNG 都包含相同的可掃描入口。
- Next: 在具備 Node/npm 的環境安裝依賴並執行 lint、production build；實際產生 PNG 後以手機掃描 QR，並驗證 Web Share 與桌機下載結果。

## 2026-07-15 – P0 Trust, Activation, and Accessibility
- Status: done
- Priority: high
- Area: Frontend UX
- Files:
  - app/layout.js
  - components/AdUnit.js
  - components/AgendaList.js
  - components/CalendarClient.js
  - components/CalendarGrid.js
  - components/CalendarSummary.js
  - components/DividendCalculator.js
  - components/DividendChart.js
  - components/DividendModal.js
  - components/FilterBar.js
  - components/Loading.js
  - components/Loading.module.css
  - components/ModalContainer.js
  - components/PortfolioModal.js
  - components/SeoContent.js
  - components/StockModal.js
  - components/UpcomingFocus.js
  - components/WatchlistModal.js
  - components/YieldListModal.js
  - lib/analytics.js
  - lib/calendarSubscribe.js
  - lib/shareCard.js
  - task.md
  - DEVELOPMENT_LOG.md
- Why: 首頁更新時間、啟用文案、手機初始視圖、觸控尺寸、Dialog 命名與全頁 loading 仍會影響資料可信度、首次啟用與無障礙體驗，且 GA4 缺少產品漏斗事件。
- Impact: 更新資訊改用 API 時間並修正排程文案；首頁改為結果導向 CTA；新增不含投資組合敏感值的 GA4 事件；保存 grid/list 偏好並以 SSR 安全 placeholder 避免手機閃動；Modal、skip link 與主要觸控目標完成可及性補強；月份更新改為保留內容的局部 loading，保留品牌臘腸狗並移除 cm 動畫文字。
- Next: 目前環境沒有 Node/npm；合併前須在可用環境執行 lint、production build、GA DebugView，以及 375px、768px、鍵盤與 reduced-motion 瀏覽器驗證。

## 2026-07-17 – Fill-Day Status Clarity

- Status: done
- Priority: high
- Area: Data Accuracy, UX/UI
- Files:

  - components/screener/ScreenerClient.js
  - components/stock/StockHistoryTable.js
  - components/stock/StockSeoArticle.js
  - DEVELOPMENT_LOG.md
- Why: 舊填息值 `0` 會進入平均值，且未評估、觀察中與逾一年未填息原本都顯示成相同的 `-`。
- Impact: 平均填息天數只採正數；歷史表區分尚未除權息、觀察中、逾一年未填息與資料待更新；選股表以已評估場次判斷是否顯示及篩選填息率，並保留舊 API fallback。
- Next: 目前環境沒有 Node/npm；合併前須在可用環境執行 lint、production build，並檢查窄螢幕表格標籤寬度。

## 2026-07-17 – Agenda List Visual Hierarchy

- Status: done
- Priority: high
- Area: UX/UI, Mobile, Accessibility
- Files:

  - components/AgendaList.js
  - DEVELOPMENT_LOG.md
- Why: 日期收合已解決手機清單過長，但日期分類與股票明細的視覺層級仍接近一般卡片列表，不利於快速掃描大量發放資料。
- Impact: 清單改為單一輕量 Accordion 容器；日期列加入月份日期標記、星期、事件數、自選股數與適用時的預估入帳摘要；股票列改為代號與名稱在左、股利資訊在右。切換日期時會在版面重排後將新展開的日期固定為捲動錨點，避免不同明細長度造成視線跳動；同時保留單一展開、今天定位、鍵盤焦點、ARIA 關聯及 reduced-motion 支援。沒有新增 UI 套件或改變資料流程。
- Next: 目前環境沒有 Node/npm；合併前須在可用環境執行 lint、production build，並於 320px、375px、768px 驗證長股票名稱、複合股利、自選入帳及跨長短日期切換的錨點位置。

## Backlog

### Item 1
- Priority: high
- Status: done
- Category: UX/UI
- Owner: TBD
- Note: 已補上 URL -> state 同步與 `router.replace` guard，避免不必要 navigation 並改善返回 / 前進時的 query state 還原。
- Due: TBD

### Item 2
- Priority: high
- Status: todo
- Category: Security
- Owner: TBD
- Note: 將舊有 axios 呼叫改寫成 `proxyGet` 並共用錯誤處理；`CalendarClient`、`WatchlistModal` 仍繞過 helper，沒有統一 token 驗證與失敗訊息。
- Due: TBD

### Item 3
- Priority: medium
- Status: todo
- Category: Infrastructure
- Owner: TBD
- Note: 安裝依賴、產生 lockfile、串接 lint/test CI，以維護版本鎖定並提早攔截回歸問題。
- Due: TBD
