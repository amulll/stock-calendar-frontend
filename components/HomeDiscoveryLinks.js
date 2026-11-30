import Link from "next/link";

import { getTaipeiDate } from "../lib/stockMetadata.mjs";
import { getHomeMonthLinks, pickHomeStockLinks } from "../lib/seoLinks.mjs";

const toolLinks = [
  { href: "/ex-dividend/upcoming", label: "近期除權息與最後買進日" },
  { href: "/stock", label: "個股股利總覽" },
  { href: "/ranking/high-yield", label: "高殖利率排行" },
  { href: "/ranking/consecutive-dividend", label: "連續配息排行" },
  { href: "/screener", label: "存股選股表" },
];

const chipClass =
  "inline-flex min-h-11 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400";

function formatPayDate(payDate) {
  if (!payDate) return "發放日未定";
  const [, month, day] = payDate.split("-");
  return `${Number(month)}/${Number(day)} 發放`;
}

// 伺服器端輸出的探索連結：首頁日曆要等 hydration 才渲染，且個股是 onClick 開啟，
// 搜尋引擎無法從首頁跟到月份頁與個股頁；這裡用一般 <a href> 補上入口。
export default function HomeDiscoveryLinks({ dividends }) {
  const monthLinks = getHomeMonthLinks();
  const stockLinks = pickHomeStockLinks(dividends, getTaipeiDate(new Date()));

  return (
    <section
      className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm"
      aria-labelledby="homepage-discovery-title"
    >
      <div className="mx-auto max-w-4xl px-5 py-7 text-slate-600 md:px-8 md:py-9">
        <h2
          id="homepage-discovery-title"
          className="text-xl font-black tracking-tight text-slate-950 md:text-2xl"
        >
          依月份與個股查股利
        </h2>

        <h3 className="mt-5 text-sm font-black text-slate-900">除權息月份一覽</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {monthLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={chipClass}>
                {link.label}除權息{link.isCurrent ? "（本月）" : ""}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/ex-dividend" className={chipClass}>
              全部月份 →
            </Link>
          </li>
        </ul>

        <h3 className="mt-5 text-sm font-black text-slate-900">排行與工具</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {toolLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={chipClass}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        {stockLinks.length > 0 && (
          <>
            <h3 className="mt-5 text-sm font-black text-slate-900">近期發放股利的個股</h3>
            <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {stockLinks.map((stock) => (
                <li key={stock.code}>
                  <Link
                    href={`/stock/${stock.code}`}
                    className="flex min-h-11 flex-col justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 transition hover:border-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    <span className="text-sm font-bold text-slate-800">
                      {stock.name ? `${stock.name} ` : ""}
                      <span className="font-mono text-slate-500">{stock.code}</span>
                    </span>
                    <span className="text-xs text-slate-500">{formatPayDate(stock.payDate)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/stock"
              className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              查看全部個股 →
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
