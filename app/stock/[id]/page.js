import Link from "next/link";
import { ArrowLeft, Banknote } from "lucide-react";
import { notFound } from "next/navigation";
import AdUnit from "../../../components/AdUnit";
import { cache } from "react";
import DividendCalculator from "../../../components/DividendCalculator";
import DividendChart from "../../../components/DividendChart";
import StockHistoryTable from "../../../components/stock/StockHistoryTable";
import StockSeoArticle from "../../../components/stock/StockSeoArticle";
import IncomeCompositionBar from "../../../components/stock/IncomeCompositionBar";
import StockWatchlistActions from "../../../components/stock/StockWatchlistActions";
import StockFillSummary from "../../../components/stock/StockFillSummary";
import RelatedStocks from "../../../components/stock/RelatedStocks";
import { getServerBackendUrl } from "../../../lib/backend";
import { getDividendType, exDateLabel, estimateSuffix } from "../../../lib/dividendEvent";
import { getEventYield } from "../../../lib/yieldMetrics.mjs";
import { buildStockMetadataTitle, getTaipeiDate } from "../../../lib/stockMetadata.mjs";
import {
  buildDatasetDescription,
  buildStockMetaDescription,
  buildStockSummary,
  pickHeadlineEvent,
} from "../../../lib/stockSummary.mjs";

// 設定 ISR 快取時間：股利資料一天最多變一次，1 小時重新驗證足夠，
// 大幅降低後端負載並加快 SEO 頁面的 TTFB
export const revalidate = 3600;
// 沒有 generateStaticParams 的動態路由，Next 14.1 預設當成動態頁渲染（每次請求都回 no-store），revalidate 不會生效。
// 本頁沒有用到 headers()/cookies()/searchParams（以 dynamic = "error" 建置驗證過），明確指定為靜態以啟用 ISR。
export const dynamic = "force-static";

const STOCK_META_IMAGE = "https://ugoodly.com/ugoodly_1200x630.png";

function buildStockFallbackDescription(stockCode) {
  return `查詢 ${stockCode} 的股利發放日、除權息日期、歷年配息與殖利率變化，搭配免費股利計算機快速試算存股回報。`;
}

// 資料抓取函式
const getStockData = cache(async (id) => {
  const API_URL = getServerBackendUrl();
  const SERVICE_TOKEN = process.env.SERVICE_TOKEN;

  try {
    const res = await fetch(`${API_URL}/api/stock/${id}`, {
      next: { revalidate: 3600 },
      headers: {
          "X-Service-Token": SERVICE_TOKEN
      }
    });

    if (res.status === 404) return null;
    if (!res.ok) {
      throw new Error(`Stock detail API returned ${res.status} for ${id}`);
    }
    return res.json(); // 預期回傳 { info: {...}, history: [...] }
  } catch (error) {
    console.error("Fetch stock error:", error);
    throw error;
  }
});

// 1. 動態生成 SEO Metadata
export async function generateMetadata({ params }) {
  const { id } = params;
  const data = await getStockData(id);
  const fallbackDescription = buildStockFallbackDescription(id);

  // 檢查 info 是否存在
  if (!data || !data.info) {
    return {
      title: `${id} 股利資訊查詢 - uGoodly`,
      description: fallbackDescription,
      alternates: {
        canonical: `https://ugoodly.com/stock/${id}`,
      },
      openGraph: {
        title: `${id} 股利資訊查詢`,
        description: fallbackDescription,
        url: `https://ugoodly.com/stock/${id}`,
        siteName: "uGoodly 股利日曆",
        locale: "zh_TW",
        type: "website",
        images: [
          {
            url: STOCK_META_IMAGE,
            width: 1200,
            height: 630,
            alt: "uGoodly 股利日曆",
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: `${id} 股利資訊查詢`,
        description: fallbackDescription,
        images: [STOCK_META_IMAGE],
      },
      robots: { index: false, follow: true },
    };
  }

  const { info, history } = data;
  const metaDescription = buildStockMetaDescription({
    stockName: info.stock_name,
    stockCode: id,
    history,
    today: getTaipeiDate(),
  });

  return {
    title: buildStockMetadataTitle({
      stockName: info.stock_name,
      stockCode: id,
      history,
    }),
    description: metaDescription,
    alternates: {
      canonical: `https://ugoodly.com/stock/${id}`,
    },
    robots: {
      index: data.seo?.is_indexable === true,
      follow: true,
    },
    openGraph: {
      title: `${info.stock_name} (${id}) 股利發放日與試算`,
      description: metaDescription,
      url: `https://ugoodly.com/stock/${id}`,
      siteName: 'uGoodly 股利日曆',
      locale: 'zh_TW',
      type: 'website',
      images: [
        {
          url: STOCK_META_IMAGE,
          width: 1200,
          height: 630,
          alt: "uGoodly 股利日曆",
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${info.stock_name} (${id}) 股利日曆`,
      description: metaDescription,
      images: [STOCK_META_IMAGE],
    },
  };
}


// 3. 頁面主體
export default async function StockPage({ params }) {
  const { id } = params;
  const data = await getStockData(id);

  // 檢查 info 是否存在
  if (!data || !data.info) {
    return notFound();
  }

  // 解構 info 與 history
  const { info, metrics, history } = data;
  const displayMarket = (info.market_type === "TPEX" || info.market_type === "上櫃") ? "上櫃" : "上市";
  const today = getTaipeiDate();

  // 找出「最新一期」配息 (用於顯示 Header 的殖利率、股利與試算機)。
  // 領息站定位：headline 以「有配發現金股利」的場次為主；純除權(配股、無現金)不主導
  // headline，只有當該股從未配過現金時才退而顯示。純除權事件仍完整保留在下方歷史發放紀錄表。
  // 規則在 lib/stockSummary.mjs，與 meta description 共用。
  // 除權息日當天已來不及取得該次權利，只有尚未到期的事件 (hasUpcomingEvent) 才可用目前持股試算。
  const { event: headlineEvent, isUpcoming: hasUpcomingEvent } = pickHeadlineEvent(history, today);
  const latestEvent = headlineEvent || { cash_dividend: 0, ex_date: null, pay_date: null };
  const headlineSummary = buildStockSummary({
    stockName: info.stock_name,
    stockCode: id,
    event: headlineEvent,
    isUpcoming: hasUpcomingEvent,
    today,
  });

  // 最近一筆「有配息組成資料」的場次 (僅 ETF 有；一般個股為 null)
  const latestComposition = [...history]
    .filter((item) => item.income_composition && item.ex_date)
    .sort((a, b) => new Date(b.ex_date) - new Date(a.ex_date))[0] || null;

  const eventYield = getEventYield(latestEvent);
  const currentYieldRate = eventYield === null ? "--" : eventYield.toFixed(2);
  const historyDates = history.map((item) => item.ex_date).filter(Boolean).sort();

  // 準備結構化資料 (使用 info)
  const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Dataset",
      "name": `${info.stock_name} (${id}) 歷年股利資料`,
      // Google 要求 Dataset description 50～5000 字元；短名稱（如 6116 彩晶）原本只有約 40 字元
      "description": buildDatasetDescription({ stockName: info.stock_name, stockCode: id, history }),
      "url": `https://ugoodly.com/stock/${id}`,
      "isAccessibleForFree": true,
      "license": "https://ugoodly.com/data-terms",
      "creator": { "@type": "Organization", "name": "uGoodly" },
      ...(historyDates.length > 0
        ? { "temporalCoverage": `${historyDates[0]}/${historyDates[historyDates.length - 1]}` }
        : {}),
      ...(data.data_maintained_at ? { "dateModified": data.data_maintained_at } : {})
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
        {
        "@type": "ListItem",
        "position": 1,
        "name": "首頁",
        "item": "https://ugoodly.com"
        },
        {
        "@type": "ListItem",
        "position": 2,
        "name": `${info.stock_name} (${id})`,
        "item": `https://ugoodly.com/stock/${id}`
        }
    ]
  };

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-4 md:px-8 md:py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <div className="mx-auto max-w-6xl">
        <div className="mb-3 md:mb-4">
          <Link href="/" className="inline-flex items-center text-sm font-medium text-slate-500 transition hover:text-blue-600">
            <ArrowLeft size={20} className="mr-2" />
            回首頁日曆
          </Link>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">

          {/* Header */}
          <div className="border-b border-slate-200 bg-white p-4 md:p-5">
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_520px] md:items-end">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-sm font-bold text-slate-800">
                    {id}
                  </span>
                  <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-sm text-slate-500">
                    {displayMarket}
                  </span>
                </div>
                <h1 className="text-2xl font-black tracking-tight text-slate-950 md:text-3xl">
                  {info.stock_name}{" "}
                  <span className="text-lg font-bold text-slate-500 md:text-xl">({id}) 股利與除息日</span>
                </h1>
                <p className="mt-2 text-sm leading-6 text-slate-700">
                  {headlineSummary || "股利發放、殖利率、歷史配息與試算工具。"}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  股價更新至 {info.last_trade_date || "—"}；股利資料維護至 {data.data_maintained_at?.slice(0, 10) || "—"}。
                  兩者更新時間可能不同。
                </p>
                <div className="mt-3">
                  <StockWatchlistActions
                    stockCode={id}
                    stockName={info.stock_name}
                  />
                </div>
              </div>

              {/* 股價與殖利率儀表板 */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
                  <div className="mb-1 text-[11px] font-semibold text-slate-500">最新收盤價</div>
                  <div className="text-xl font-black tracking-tight text-slate-950">
                    {info.daily_price ? `$${info.daily_price}` : "--"}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-700">
                  <div className="mb-1 text-[11px] font-semibold text-slate-500">
                    {getDividendType(latestEvent) === "stock" ? "股票股利" : `現金股利${estimateSuffix(latestEvent)}`}
                  </div>
                  <div className="text-xl font-black tracking-tight text-slate-950">
                    {getDividendType(latestEvent) === "stock"
                      ? `配股 ${Number(latestEvent.stock_dividend || 0)}`
                      : Number(latestEvent.cash_dividend).toFixed(3)}
                  </div>
                </div>
                <div className={`rounded-lg border px-3 py-2.5
                    ${currentYieldRate !== "--" && Number(currentYieldRate) > 5 ? "border-slate-300 bg-slate-50 text-slate-900" : "border-slate-200 bg-white text-slate-700"}
                `}>
                  <div className="mb-1 text-[11px] font-semibold opacity-80">
                    最新一期參考殖利率
                  </div>
                  <div className="flex items-center gap-2 text-xl font-black tracking-tight">
                    {currentYieldRate !== "--" ? `${currentYieldRate}%` : "--"}
                    {currentYieldRate !== "--" && Number(currentYieldRate) > 5 && <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-black text-slate-600">高</span>}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="space-y-4 p-4 md:p-5">

            {/* 最新股利區塊 (資料來自 latestEvent) */}
            <section className="rounded-lg border border-slate-200 bg-white">
              <h2 className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 text-base font-black tracking-tight text-slate-900">
                <Banknote className="text-slate-500" /> 最新股利資訊
              </h2>
              <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
                <div>
                  <div className="mb-1 text-sm font-semibold text-slate-500">
                    {getDividendType(latestEvent) === "stock" ? "股票股利" : `現金股利${estimateSuffix(latestEvent)}`}
                  </div>
                  <div className="text-2xl font-black tracking-tight text-slate-950 md:text-3xl">
                    {getDividendType(latestEvent) === "stock" ? (
                      <>配股 {Number(latestEvent.stock_dividend || 0)}</>
                    ) : (
                      <>
                        {Number(latestEvent.cash_dividend).toFixed(3)} <span className="text-base font-normal text-slate-500">元</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="mb-3 text-sm font-semibold text-slate-500">股利時程</div>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <div>
                      <div className="text-xs font-semibold text-slate-500">{exDateLabel(latestEvent)}</div>
                      <div className="mt-1 whitespace-nowrap text-base font-black text-slate-900">
                        {latestEvent.ex_date || "尚未公布"}
                      </div>
                      {hasUpcomingEvent && latestEvent.last_buy_date && (
                        <div className="mt-1 whitespace-nowrap text-xs font-semibold text-blue-700">
                          最後買進日 {latestEvent.last_buy_date}
                          {latestEvent.last_buy_date_status === "official_twse" ? "" : "（預估）"}
                        </div>
                      )}
                    </div>
                    <div className="h-px w-8 bg-slate-300 md:w-12" />
                    <div className="text-right">
                      <div className="text-xs font-semibold text-slate-500">發放日期</div>
                      <div className="mt-1 whitespace-nowrap text-base font-black text-slate-900">
                        {latestEvent.pay_date || "尚未公布"}
                      </div>
                    </div>
                  </div>
                  <Link
                    href="/knowledge/dividend-pay-date"
                    className="mt-3 inline-flex text-xs font-bold text-blue-700 hover:underline"
                  >
                    股利什麼時候入帳？實領金額怎麼算 →
                  </Link>
                </div>
              </div>
            </section>

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.8fr)]">
              {/* 股利試算機 */}
              <section>
                {latestEvent.adjusted_cash_dividend !== null && latestEvent.adjusted_cash_dividend !== undefined ? (
                  <DividendCalculator
                      stockName={info.stock_name}
                      cashDividend={latestEvent.adjusted_cash_dividend}
                      stockPrice={info.daily_price}
                      originalCashDividend={latestEvent.cash_dividend}
                      shareBasisFactor={latestEvent.share_basis_factor}
                      isHistoricalEvent={!hasUpcomingEvent}
                      payoutFrequency={metrics?.frequency}
                  />
                ) : (
                  <div className="h-full rounded-xl border border-amber-200 bg-amber-50 p-5">
                    <h2 className="text-lg font-black text-slate-900">股份基準換算資料待更新</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-700">
                      為避免股票分割或減資造成試算金額錯置，目前暫不使用未完成股份基準確認的股利資料。
                    </p>
                  </div>
                )}
              </section>

              {/* 歷年股利圖表 */}
              <section>
                  <DividendChart history={history} />
              </section>
            </div>

            {/* ETF 配息組成 (突顯收益平準金) */}
            {latestComposition && (
              <IncomeCompositionBar
                composition={latestComposition.income_composition}
                exDate={latestComposition.ex_date}
              />
            )}

            {/* 歷史發放紀錄 */}
            <StockFillSummary metrics={metrics} />

            <StockHistoryTable history={history} />

            {/* SEO 描述文章 */}
            <section className="rounded-lg border border-slate-200 bg-slate-50 p-4 md:p-5">
              <StockSeoArticle
                info={info}
                latestDividend={latestEvent}
                metrics={metrics}
                isUpcomingEvent={hasUpcomingEvent}
              />
            </section>

            <RelatedStocks groups={data.related_groups} stocks={data.related_stocks} />

            <section className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-600">
              <p>
                資料來源、殖利率基準、填息樣本與股份分割換算方式，請參閱{" "}
                <Link href="/methodology" className="font-semibold text-blue-700 hover:underline">資料來源與計算方法</Link>。
              </p>
              {data.seo?.is_indexable === false && (
                <p className="mt-1 text-slate-500">
                  此頁歷史資料仍可使用；目前未列入搜尋索引，直到累積足夠研究資料或出現當年度公告。
                </p>
              )}
            </section>

            <div className="mt-8">
              <AdUnit type="rectangle" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
