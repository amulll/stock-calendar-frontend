import Link from "next/link";
import { cache } from "react";
import { ArrowLeft } from "lucide-react";

import BreadcrumbJsonLd from "../../components/BreadcrumbJsonLd";
import { getServerBackendUrl } from "../../lib/backend";
import { groupStocksForIndex } from "../../lib/seoLinks.mjs";

// 個股總覽：以一般 <a href> 列出 sitemap 同一份可索引個股，讓搜尋引擎能從站內連結走到每一檔。
// 不在 build 時預先產生：build 環境若連不到後端，會把 noindex 的錯誤頁當成有效頁快取。
// force-dynamic 會讓下方 fetch 也變成 no-store（每個請求都打後端），後端 seo-index 有 Redis 快取（24 小時），成本可接受。
export const dynamic = "force-dynamic";

const PAGE_URL = "https://ugoodly.com/stock";

// 與 app/sitemap.js 使用同一個後端 eligibility 清單；失敗時回傳 null，不退回列出所有股票
const getIndexableStocks = cache(async () => {
  try {
    const response = await fetch(`${getServerBackendUrl()}/api/stocks/seo-index`, {
      next: { revalidate: 86400 },
      headers: { "X-Service-Token": process.env.SERVICE_TOKEN },
    });
    if (!response.ok) throw new Error(`SEO index API returned ${response.status}`);
    const data = await response.json();
    return Array.isArray(data) ? data : null;
  } catch (error) {
    console.error("[Stock index] SEO stock inventory unavailable:", error);
    return null;
  }
});

export async function generateMetadata() {
  const stocks = await getIndexableStocks();
  const available = Array.isArray(stocks) && stocks.length > 0;
  return {
    title: "台股個股股利總覽｜上市櫃股票與 ETF 配息日、殖利率查詢 - uGoodly",
    description:
      "依類別與代號瀏覽台股上市櫃股票、ETF 與債券 ETF，點選個股查看現金股利發放日、除權息日期、歷年配息與殖利率。",
    alternates: { canonical: PAGE_URL },
    robots: { index: available, follow: true },
    openGraph: {
      title: "台股個股股利總覽 - uGoodly",
      description: "依類別與代號瀏覽台股個股與 ETF 的股利資訊。",
      url: PAGE_URL,
      type: "website",
    },
  };
}

export default async function StockIndexPage() {
  const stocks = await getIndexableStocks();
  const groups = groupStocksForIndex(stocks || []);
  const total = groups.reduce((sum, group) => sum + group.total, 0);

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-5 md:px-8 md:py-7">
      <BreadcrumbJsonLd items={[{ name: "個股股利總覽", path: "/stock" }]} />
      <div className="mx-auto max-w-6xl">
        <div className="mb-4">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-sm font-bold text-slate-600 transition hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <ArrowLeft size={18} className="mr-2" aria-hidden="true" />
            回股利日曆
          </Link>
        </div>

        <header className="rounded-xl border border-slate-200 bg-white p-5 md:p-7">
          <p className="text-xs font-black tracking-[0.14em] text-blue-700">個股總覽</p>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950 md:text-3xl">
            台股個股股利總覽
          </h1>
          <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-600">
            依類別與代號列出有足夠配息紀錄、或今年已公告股利的台股上市櫃股票與 ETF，共 {total} 檔。點選個股可查看現金股利發放日、除權息日期、歷年配息與事件參考殖利率；想依除息月份查詢，請看
            <Link href="/ex-dividend" className="mx-1 font-bold text-blue-700 hover:underline">
              除權息月曆
            </Link>
            。
          </p>
          {groups.length > 1 && (
            <nav aria-label="類別" className="mt-4 flex flex-wrap gap-2">
              {groups.map((group) => (
                <a
                  key={group.key}
                  href={`#${group.key}`}
                  className="inline-flex min-h-11 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
                >
                  {group.label}（{group.total}）
                </a>
              ))}
            </nav>
          )}
        </header>

        {groups.length === 0 && (
          <p className="mt-4 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
            個股清單暫時無法載入，請稍後再試，或從
            <Link href="/" className="mx-1 font-bold text-blue-700 hover:underline">
              股利日曆
            </Link>
            搜尋股票。
          </p>
        )}

        {groups.map((group) => (
          <section
            key={group.key}
            id={group.key}
            className="mt-4 scroll-mt-4 rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2 className="text-lg font-black text-slate-900">
              {group.label}
              <span className="ml-2 text-sm font-bold text-slate-500">{group.total} 檔</span>
            </h2>
            {group.sections.map((section) => (
              <div key={section.label || group.key} className="mt-3">
                {section.label && (
                  <h3 className="text-sm font-bold text-slate-600">代號 {section.label}</h3>
                )}
                {/* 約 1,900 個連結：樣式集中在 <ul> 以縮小 HTML 與 RSC payload */}
                <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 [&_a]:flex [&_a]:min-h-11 [&_a]:items-center [&_a]:gap-2 [&_a]:rounded [&_a]:px-1 [&_a]:text-sm [&_a]:text-slate-700 [&_a:hover]:bg-slate-50 [&_a:hover]:text-blue-700 [&_span]:font-mono [&_span]:text-slate-500">
                  {section.items.map((stock) => (
                    <li key={stock.code}>
                      <Link href={`/stock/${stock.code}`}>
                        <span>{stock.code}</span>
                        {stock.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
