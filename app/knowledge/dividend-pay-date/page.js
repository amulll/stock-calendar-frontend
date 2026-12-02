import Link from "next/link";
import { ArrowLeft, Banknote } from "lucide-react";

import BreadcrumbJsonLd from "../../../components/BreadcrumbJsonLd";

const PAGE_URL = "https://ugoodly.com/knowledge/dividend-pay-date";
const PUBLISHED_AT = "2026-12-02";
const HEADLINE = "股利什麼時候入帳？除息後多久發放、實領金額怎麼算";
const DESCRIPTION =
  "台股現金股利在「現金股利發放日」匯入股東登記的帳戶。uGoodly 統計 5,131 筆配息：個股從除息到發放中位數 28 天、ETF 24 天。說明最後買進日、發放日、二代健保補充保費與匯費。";

// 統計：uGoodly 資料庫中，除息日落在 2025-01 ~ 2026-11、有現金股利且已公告發放日的事件（2026-12-02 計算）
const GAP_STATS = [
  { label: "個股", count: "3,121", median: 28, middle: "24 – 30 天", p90: 34, buckets: [13, 67, 20] },
  { label: "ETF", count: "2,010", median: 24, middle: "23 – 27 天", p90: 29, buckets: [16, 78, 6] },
];
const BUCKET_LABELS = ["21 天內", "22 – 30 天", "31 – 45 天"];

export const metadata = {
  title: `${HEADLINE}｜uGoodly`,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: { title: HEADLINE, description: DESCRIPTION, url: PAGE_URL, type: "article" },
};

const articleJsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: HEADLINE,
  description: DESCRIPTION,
  mainEntityOfPage: PAGE_URL,
  datePublished: PUBLISHED_AT,
  dateModified: PUBLISHED_AT,
  author: { "@type": "Organization", name: "uGoodly", url: "https://ugoodly.com" },
  publisher: { "@type": "Organization", name: "uGoodly", url: "https://ugoodly.com" },
};

const linkClass = "font-bold text-blue-700 hover:underline";

function Card({ children }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8">{children}</section>;
}

export default function DividendPayDateArticle() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 md:px-8 md:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <BreadcrumbJsonLd
        items={[
          { name: "股市小教室", path: "/knowledge" },
          { name: "股利什麼時候入帳", path: "/knowledge/dividend-pay-date" },
        ]}
      />
      <article className="mx-auto max-w-3xl">
        <Link href="/knowledge" className="inline-flex items-center text-sm font-semibold text-slate-500 hover:text-blue-700">
          <ArrowLeft size={18} className="mr-2" aria-hidden="true" /> 回股利知識庫
        </Link>

        <header className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 md:p-9">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            <Banknote size={15} aria-hidden="true" /> 領息時間表
          </div>
          <h1 className="text-3xl font-black leading-tight tracking-tight text-slate-950 md:text-4xl">{HEADLINE}</h1>
          <p className="mt-4 text-base leading-7 text-slate-700">
            台股的現金股利會在<strong>「現金股利發放日」</strong>匯入你登記的收款帳戶，通常就是證券交割帳戶。依 uGoodly 統計 5,131 筆現金股利，
            <strong>個股從除息日到發放日的中位數是 28 天、ETF 是 24 天</strong>，也就是除息後大約 3 到 4 週入帳；實際日期以每家公司公告的發放日為準。
          </p>
          <p className="mt-3 text-xs text-slate-500">發布：{PUBLISHED_AT}・uGoodly 編輯整理</p>
        </header>

        <div className="mt-5 space-y-5 text-[15px] leading-8 text-slate-700">
          <Card>
            <h2 className="text-xl font-black text-slate-950">先分清楚三個日期</h2>
            <dl className="mt-4 space-y-4">
              <div>
                <dt className="font-black text-slate-900">最後買進日</dt>
                <dd>除息交易日的前一個交易日。這天收盤前買進並持有，才能參與這次配息。</dd>
              </div>
              <div>
                <dt className="font-black text-slate-900">除息交易日</dt>
                <dd>
                  這天以後買進的股票，就不能享有這次的現金股利；股價也會在這天扣掉股利，以「前一日收盤價減現金股利」作為除息參考價。
                </dd>
              </div>
              <div>
                <dt className="font-black text-slate-900">現金股利發放日</dt>
                <dd>公司或 ETF 投信實際把錢匯給股東的日子，也就是「入帳日」。由公司公告，每家不同。</dd>
              </div>
            </dl>
            <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-7">
              <p className="font-black text-slate-900">例子：台積電（2330）2026 年 12 月這次配息</p>
              <p>
                最後買進日 12/9（週三）→ 除息交易日 12/10（週四）→ 現金股利發放日 2027/1/7（週四），從除息到入帳 28 天，剛好是個股的中位數。
                最新日期可在 <Link href="/stock/2330" className={linkClass}>台積電股利頁</Link> 查看。
              </p>
            </div>
          </Card>

          <Card>
            <h2 className="text-xl font-black text-slate-950">除息後多久入帳？用 5,131 筆配息算給你看</h2>
            <p className="mt-3">
              統計範圍：uGoodly 資料庫中，除息日落在 2025 年 1 月到 2026 年 11 月、有現金股利且已公告發放日的事件，計算「發放日 − 除息日」的天數。
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="py-2 pr-2" scope="col">類型</th>
                    <th className="px-2 py-2 text-right" scope="col">筆數</th>
                    <th className="px-2 py-2 text-right" scope="col">中位數</th>
                    <th className="px-2 py-2 text-right" scope="col">中間一半</th>
                    <th className="py-2 pl-2 text-right" scope="col">9 成以內</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {GAP_STATS.map((row) => (
                    <tr key={row.label}>
                      <th className="py-2.5 pr-2 font-black text-slate-900" scope="row">{row.label}</th>
                      <td className="px-2 py-2.5 text-right">{row.count}</td>
                      <td className="px-2 py-2.5 text-right font-black text-slate-900">{row.median} 天</td>
                      <td className="px-2 py-2.5 text-right">{row.middle}</td>
                      <td className="py-2.5 pl-2 text-right">{row.p90} 天</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {GAP_STATS.map((row) => (
                <div key={row.label} className="rounded-xl border border-slate-200 p-4">
                  <p className="text-sm font-black text-slate-900">{row.label}：除息到發放的天數分布</p>
                  <ul className="mt-3 space-y-2 text-sm">
                    {row.buckets.map((value, index) => (
                      <li key={BUCKET_LABELS[index]}>
                        <div className="flex justify-between">
                          <span>{BUCKET_LABELS[index]}</span>
                          <span className="font-bold text-slate-900">{value}%</span>
                        </div>
                        <div className="mt-1 h-2 rounded-full bg-slate-100" aria-hidden="true">
                          <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${value}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <ul className="mt-5 list-disc space-y-2 pl-5">
              <li>個股有 80% 在除息後 30 天內發放，超過 99% 在 45 天內；超過 45 天的不到 1%。</li>
              <li>ETF 時間更集中，94% 在除息後 30 天內發放。</li>
              <li>發放日沒有落在週末的紀錄，最常見的是<strong>週五（38%）</strong>，其次是週四（21%）。</li>
              <li>除權息旺季（6 到 8 月）個股的中位數約 26 到 27 天，比其他月份（28 到 29 天）略短 1 到 3 天。</li>
            </ul>
            <p className="mt-3 text-sm text-slate-500">
              統計只描述已發生的事件，不代表任何一家公司的下一次發放時間；請以公司公告的發放日為準。
            </p>
          </Card>

          <Card>
            <h2 className="text-xl font-black text-slate-950">入帳金額為什麼比算的少？</h2>
            <p className="mt-3">
              應領現金股利 = 每股現金股利 × 除息時持有股數。實際入帳前，可能還會扣掉兩筆：
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                <strong>二代健保補充保費：</strong>單次股利所得達新臺幣 2 萬元時，依 2.11% 先扣繳，單次超過 1,000 萬元以 1,000 萬元計算。股利所得包含現金股利與股票股利。
              </li>
              <li>
                <strong>匯費：</strong>跨行匯款時，發放單位可能從股利中扣除匯費，常見是 10 元，但各公司不同；把收款帳戶設在與發放銀行相同的銀行，有機會免扣。
              </li>
            </ul>
            <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-7">
              <p className="font-black text-slate-900">試算：台積電每股配 7 元，持有 3 張（3,000 股）</p>
              <p>
                應領 7 × 3,000 = 21,000 元，達 2 萬元門檻，補充保費約 21,000 × 2.11% ≈ 443 元；再扣匯費（假設 10 元），實際入帳約 20,547 元。
                實際金額以股利通知書為準。
              </p>
            </div>
            <p className="mt-4 text-sm text-slate-500">
              ETF 的配息若包含股利所得以外的收益（例如資本利得、收益平準金），補充保費的計算基礎不同，請以投信公告與股利通知書為準。費率與門檻以健保署最新公告為準。
            </p>
          </Card>

          <Card>
            <h2 className="text-xl font-black text-slate-950">配股（股票股利）怎麼入帳？</h2>
            <p className="mt-3">
              股票股利不是現金，會由集保結算所以帳簿劃撥方式，在公司指定的日期撥入你的集保帳戶，可以在券商的庫存中看到增加的股數。
            </p>
          </Card>

          <Card>
            <h2 className="text-xl font-black text-slate-950">怎麼查自己的入帳日和實領金額？</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                <Link href="/" className={linkClass}>uGoodly 股利日曆</Link>：首頁依「現金股利發放日」排列，直接看哪天有錢入帳；加入自選後可以只看自己的持股。
              </li>
              <li>
                <Link href="/ex-dividend/upcoming" className={linkClass}>近期除權息</Link>：今天起 30 天的除息日、最後買進日，以及近 14 天的現金入帳。
              </li>
              <li>個股頁的「股利時程」：每檔的除息日與發放日，例如 <Link href="/stock/0056" className={linkClass}>元大高股息 0056</Link>。</li>
              <li>集保結算所 eNotice：可查詢配息、配股的發放日與實領金額（含 ETF 收益分配）。</li>
            </ul>
          </Card>

          <Card>
            <h2 className="text-xl font-black text-slate-950">資料來源</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
              <li>
                <a className={linkClass} href="https://investoredu.twse.com.tw/Pages/TWSE_InvestmentQA.aspx?ID=1" target="_blank" rel="noopener noreferrer">
                  臺灣證券交易所 投資人知識網：除權除息常見問答
                </a>
              </li>
              <li>
                <a className={linkClass} href="https://www.nhi.gov.tw/ch/dl-26432-f744a781bf4043618d0bd5b4a4c5518a-1.pdf" target="_blank" rel="noopener noreferrer">
                  衛生福利部中央健康保險署：補充保險費說明
                </a>
              </li>
              <li>
                <a className={linkClass} href="https://www.tdcc.com.tw/portal/zh/service/corpAction" target="_blank" rel="noopener noreferrer">
                  臺灣集中保管結算所：股務服務（配發有價證券採帳簿劃撥）
                </a>
              </li>
              <li>
                <a className={linkClass} href="https://www.tdcc.com.tw/portal/pagedoc/zmCcAHnt" target="_blank" rel="noopener noreferrer">
                  臺灣集中保管結算所：eNotice 股利發放電子通知
                </a>
              </li>
              <li>
                天數統計：uGoodly 資料庫（資料參考證交所、櫃買中心與公開資訊觀測站），計算方式見
                <Link href="/methodology" className={`ml-1 ${linkClass}`}>資料來源與計算方法</Link>。
              </li>
            </ul>
          </Card>

          <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-amber-950">
            本文整理股利發放流程與歷史統計，不構成投資建議。各公司的發放日、匯費與扣繳金額，請以公司公告與股利通知書為準。
          </aside>
        </div>
      </article>
    </main>
  );
}
