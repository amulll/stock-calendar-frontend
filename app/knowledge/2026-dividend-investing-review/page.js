import Link from "next/link";
import { ArrowLeft, LineChart } from "lucide-react";

import BreadcrumbJsonLd from "../../../components/BreadcrumbJsonLd";
import { POPULAR_ETFS, SCREEN_RESULTS } from "./reviewData.mjs";

const PAGE_PATH = "/knowledge/2026-dividend-investing-review";
const PAGE_URL = `https://ugoodly.com${PAGE_PATH}`;
const PUBLISHED_AT = "2026-12-04";
const MODIFIED_AT = "2026-12-14";
const DATA_CUTOFF = "2026/11/30";
const HEADLINE = "2026 存股回顧與 2027 觀察：從 2,676 次除權息看殖利率、填息與配息穩定度";
const DESCRIPTION =
  "整理 2026 年 1 到 11 月台股 2,676 次除權息：個股殖利率中位數 3.12%、30 天內填息 67.3%，787 檔個股 11 年每年配息。比較高股息 ETF 配息、月月配組合，並公開 2027 存股觀察的篩選條件與結果。";

// 統計（uGoodly 資料庫，除息日 2026/1/1 ~ 11/30，另註明者除外；2026-12-03 計算，2026-12-14 更新）
const EVENT_COUNTS = [
  { label: "個股", values: [1564, 1619, 1568] },
  { label: "股票型 ETF", values: [201, 314, 416] },
  { label: "債券 ETF", values: [354, 524, 650] },
];
const STOCK_MONTHS = [10, 1, 100, 82, 25, 359, 596, 256, 104, 26, 9];
const ETF_MONTHS = [104, 80, 92, 91, 86, 88, 123, 89, 96, 110, 107];

const YIELD_BY_YEAR = [
  { year: 2023, n: "1,467", median: "3.59", p25: "2.10", p75: "5.31", over5: "28.1", over7: "9.7" },
  { year: 2024, n: "1,458", median: "2.86", p25: "1.77", p75: "4.18", over5: "12.2", over7: "1.2" },
  { year: 2025, n: "1,509", median: "3.79", p25: "2.08", p75: "5.11", over5: "27.4", over7: "5.4" },
  { year: 2026, n: "1,460", median: "3.12", p25: "1.56", p75: "4.86", over5: "23.4", over7: "5.1" },
];
const YIELD_BUCKETS = [
  { label: "未滿 2%", count: 479 },
  { label: "2% – 3%", count: 216 },
  { label: "3% – 4%", count: 232 },
  { label: "4% – 5%", count: 192 },
  { label: "5% – 6%", count: 165 },
  { label: "6% – 7%", count: 101 },
  { label: "7% – 10%", count: 63 },
  { label: "10% 以上", count: 12 },
];
const INDUSTRY_YIELD = [
  ["建材營造", 44, 5.49],
  ["運動休閒", 18, 4.68],
  ["食品", 22, 4.22],
  ["汽車", 32, 4.09],
  ["電器電纜", 15, 4.08],
  ["航運", 24, 3.99],
  ["鋼鐵", 22, 3.9],
  ["綠能環保", 24, 3.68],
  ["電子通路", 22, 3.52],
  ["金融保險", 31, 3.48],
  ["生技醫療", 39, 3.28],
  ["電腦及週邊設備", 52, 3.06],
  ["紡織纖維", 31, 2.84],
  ["化學", 24, 2.77],
  ["通信網路", 31, 2.74],
  ["其他電子", 38, 2.73],
  ["電機機械", 39, 2.45],
  ["光電", 36, 2.43],
  ["電子零組件", 82, 1.67],
  ["半導體", 79, 1.43],
];

const FILL_BY_YEAR = [
  { year: 2022, n: "1,437", d7: "40.6", d30: "59.6", d60: "69.2" },
  { year: 2023, n: "1,485", d7: "46.3", d30: "61.8", d60: "69.0" },
  { year: 2024, n: "1,489", d7: "52.1", d30: "66.1", d60: "72.3" },
  { year: 2025, n: "1,536", d7: "46.5", d30: "62.5", d60: "71.3" },
  { year: 2026, n: "1,499", d7: "52.4", d30: "67.3", d60: "73.7" },
];
const FILL_BY_YIELD = [
  { label: "未滿 3%", fill60: "91.7", n: 745, fill365_2025: "97.0" },
  { label: "3% – 5%", fill60: "72.1", n: 438, fill365_2025: "87.7" },
  { label: "5% – 7%", fill60: "37.2", n: 250, fill365_2025: "70.7" },
  { label: "7% 以上", fill60: "20.6", n: 63, fill365_2025: "54.2" },
];

const CONSECUTIVE_YEARS = [
  { label: "1 年", count: 59 },
  { label: "2 – 3 年", count: 184 },
  { label: "4 – 5 年", count: 152 },
  { label: "6 – 7 年", count: 127 },
  { label: "8 – 10 年", count: 159 },
  { label: "11 年（2016 起每年）", count: 787 },
];

const ETF_FREQUENCY = [
  { label: "季配", equity: 35, bond: 68 },
  { label: "月配", equity: 11, bond: 24 },
  { label: "半年配", equity: 22, bond: 3 },
  { label: "年配", equity: 19, bond: 1 },
  { label: "紀錄未滿一年", equity: 28, bond: 14 },
];

const SCREEN_FUNNEL = [
  { label: "2026 年有配現金股利的個股", count: "1,468" },
  { label: "① 2016 – 2026 年每年都配現金股利", count: "787" },
  { label: "② 再加上 2026 年殖利率 4% 以上", count: "312" },
  { label: "③ 再加上 2021 – 2025 年每次配息都在一年內填息", count: "112" },
];

const FAQS = [
  {
    q: "2026 年台股存股的殖利率大概多少？",
    a: "依 uGoodly 統計，2026 年 1 到 11 月有配現金股利的 1,460 檔個股，殖利率中位數是 3.12%，中間一半落在 1.56% 到 4.86%；殖利率 5% 以上的占 23.4%。2025 年同樣算法的中位數是 3.79%。",
  },
  {
    q: "殖利率越高越好嗎？",
    a: "不一定。殖利率越高，除息時股價扣掉的比例越大，要漲回除息前價格的幅度也越大。2026 年單次殖利率 7% 以上的個股，除息後 60 天內填息的只有 20.6%；3% 以下的是 91.7%。看殖利率時，可以一起看填息紀錄與配息是否穩定。",
  },
  {
    q: "存股要選個股還是 ETF？",
    a: "兩者的資料特徵不同：個股除息集中在 6 到 8 月（2026 年占 77%），一年多半只配一次；ETF 以季配、月配為主，每個月都有除息。股票型 ETF 的配息有不少來自資本利得，金額會隨市場變動。本文只整理資料，選擇仍要依自己的資金需求與風險承受度。",
  },
  {
    q: "有沒有存股推薦名單？",
    a: "本文不推薦個股，而是公開篩選條件與結果：2016 到 2026 年每年配現金股利、2026 年殖利率 4% 以上、2021 到 2025 年每次配息都在一年內填息，共有 112 檔個股符合。條件只反映過去的配息紀錄，不代表未來表現。",
  },
  {
    q: "月月配要怎麼組合？",
    a: "季配息 ETF 的除息月份大致分成三組：1、4、7、10 月，2、5、8、11 月，以及 3、6、9、12 月，三組互相錯開，合起來每個月都有除息；例如 0056、00878、00919 分屬這三組。這只是除息月份的排列方式，不是投資組合建議；實際除息日每年略有不同，請以投信公告為準。",
  },
];

export const metadata = {
  title: "2026 存股回顧與 2027 觀察：殖利率、填息與配息穩定度｜uGoodly",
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
  dateModified: MODIFIED_AT,
  author: { "@type": "Organization", name: "uGoodly", url: "https://ugoodly.com" },
  publisher: { "@type": "Organization", name: "uGoodly", url: "https://ugoodly.com" },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
};

const linkClass = "font-bold text-blue-700 hover:underline";
const thClass = "px-2 py-2 text-right";
const tdClass = "px-2 py-2.5 text-right";

function Card({ id, children }) {
  return (
    <section id={id} className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
      {children}
    </section>
  );
}

function H2({ children }) {
  return <h2 className="text-xl font-black text-slate-950">{children}</h2>;
}

function Note({ children }) {
  return <p className="mt-3 text-sm leading-7 text-slate-500">{children}</p>;
}

function Bars({ items, color = "bg-emerald-500", unit = "" }) {
  const max = Math.max(...items.map((item) => item.count));
  return (
    <ul className="mt-3 space-y-2 text-sm">
      {items.map((item) => (
        <li key={item.label}>
          <div className="flex justify-between gap-3">
            <span>{item.label}</span>
            <span className="font-bold text-slate-900">
              {item.count.toLocaleString("en-US")}
              {unit}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-100" aria-hidden="true">
            <div className={`h-2 rounded-full ${color}`} style={{ width: `${(item.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function StockLink({ code, name }) {
  return (
    <Link href={`/stock/${code}`} className={linkClass}>
      {name} {code}
    </Link>
  );
}

function formatCash(value) {
  return Number(value).toLocaleString("en-US", { maximumFractionDigits: 3 });
}

const TOC = [
  ["summary", "2026 重點整理"],
  ["overview", "2026 配息全景：次數、月份與旺季"],
  ["yield", "殖利率分布：中位數 3.12%"],
  ["fill", "填息表現：殖利率越高，填息越慢"],
  ["stability", "配息穩定度：787 檔 11 年每年配"],
  ["etf", "高股息 ETF 觀察：頻率、配息來源與熱門 ETF"],
  ["cashflow", "存股現金流：入帳時間、月月配與稅費"],
  ["screen", "2027 存股觀察：3 個條件篩出 112 檔"],
  ["method", "資料說明與限制"],
  ["faq", "常見問題"],
];

export default function DividendInvesting2026Review() {
  const months = Array.from({ length: 11 }, (_, index) => `${index + 1} 月`);
  const stockMonthItems = STOCK_MONTHS.map((count, index) => ({ label: months[index], count }));
  const etfMonthItems = ETF_MONTHS.map((count, index) => ({ label: months[index], count }));

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 md:px-8 md:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <BreadcrumbJsonLd
        items={[
          { name: "股市小教室", path: "/knowledge" },
          { name: "2026 存股回顧與 2027 觀察", path: PAGE_PATH },
        ]}
      />
      <article className="mx-auto max-w-3xl">
        <Link href="/knowledge" className="inline-flex items-center text-sm font-semibold text-slate-500 hover:text-blue-700">
          <ArrowLeft size={18} className="mr-2" aria-hidden="true" /> 回股利知識庫
        </Link>

        <header className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 md:p-9">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            <LineChart size={15} aria-hidden="true" /> 年度資料回顧
          </div>
          <h1 className="text-3xl font-black leading-tight tracking-tight text-slate-950 md:text-4xl">{HEADLINE}</h1>
          <p className="mt-4 text-base leading-7 text-slate-700">
            2026 年 1 到 11 月，台股共有 <strong>2,676 次除權息</strong>，比 2025 年同期多 9%，增加的都來自 ETF，個股略減。
            個股的<strong>殖利率中位數 3.12%</strong>，1 到 9 月除息的個股有 <strong>67.3% 在 30 天內填息</strong>，是 2022 年以來同期最高。
            這篇用 uGoodly 資料庫的除權息紀錄，從殖利率、填息、配息穩定度與 ETF 四個角度回顧 2026 年，最後公開一組 2027 年的觀察條件。
          </p>
          <p className="mt-3 text-xs text-slate-500">
            發布：{PUBLISHED_AT}・更新：{MODIFIED_AT}・資料截至 {DATA_CUTOFF}・uGoodly 編輯整理
          </p>
        </header>

        <nav aria-label="文章目錄" className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 text-sm">
          <p className="font-black text-slate-900">目錄</p>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5">
            {TOC.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="text-blue-700 hover:underline">
                  {label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-5 space-y-5 text-[15px] leading-8 text-slate-700">
          <Card id="summary">
            <H2>2026 重點整理</H2>
            <ol className="mt-3 list-decimal space-y-2 pl-5">
              <li>
                <strong>除權息次數增加，來自 ETF：</strong>1 到 11 月 2,676 次，2025 年同期 2,458 次。股票型 ETF 從 314 次增加到 416 次、債券 ETF 從 524 次增加到 650 次，個股減少約 3%（1,619 → 1,568 次）。
              </li>
              <li>
                <strong>個股殖利率中位數 3.12%：</strong>比 2025 年的 3.79% 低；殖利率 5% 以上的個股占 23.4%。
              </li>
              <li>
                <strong>填息比往年快：</strong>1 到 9 月除息的個股，30 天內填息 67.3%，高於 2022 到 2025 年同期的 59.6% 到 66.1%。
              </li>
              <li>
                <strong>殖利率越高，填息越慢：</strong>單次殖利率 7% 以上的個股，60 天內填息只有 20.6%；3% 以下的是 91.7%。
              </li>
              <li>
                <strong>長期穩定配息的個股：</strong>787 檔個股 2016 到 2026 年每年都配現金股利；再加上殖利率與填息條件後，有 112 檔符合本文的 2027 觀察條件。
              </li>
            </ol>
          </Card>

          <Card id="overview">
            <H2>2026 配息全景：次數、月份與旺季</H2>
            <p className="mt-3">比較三年的同一段期間（1 月 1 日到 11 月 30 日）的除權息次數：</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="py-2 pr-2" scope="col">類型</th>
                    <th className={thClass} scope="col">2024 年</th>
                    <th className={thClass} scope="col">2025 年</th>
                    <th className={thClass} scope="col">2026 年</th>
                    <th className="py-2 pl-2 text-right" scope="col">2026 vs 2025</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {EVENT_COUNTS.map((row) => (
                    <tr key={row.label}>
                      <th className="py-2.5 pr-2 font-black text-slate-900" scope="row">{row.label}</th>
                      {row.values.map((value, index) => (
                        <td key={index} className={`${tdClass} ${index === 2 ? "font-black text-slate-900" : ""}`}>
                          {value.toLocaleString("en-US")}
                        </td>
                      ))}
                      <td className="py-2.5 pl-2 text-right">
                        {row.values[2] >= row.values[1] ? "+" : ""}
                        {(((row.values[2] - row.values[1]) / row.values[1]) * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Note>
              單位：次。2026 年另有 42 次特別股、存託憑證等其他標的的除權息未列入表中。12 月已公告、尚未除息的還有 131 次，不計入本文統計。
            </Note>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-black text-slate-900">個股：各月除權息次數</p>
                <Bars items={stockMonthItems} />
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-black text-slate-900">ETF（股票型＋債券）：各月除息次數</p>
                <Bars items={etfMonthItems} color="bg-blue-500" />
              </div>
            </div>
            <ul className="mt-5 list-disc space-y-2 pl-5">
              <li>
                個股除權息集中在夏天：6 到 8 月共 1,211 次，占全年 77%；光是 7 月就有 596 次（38%）。單日最多是 7 月 9 日，有 60 檔個股同一天除權息。
              </li>
              <li>ETF 每個月都有 80 到 123 次除息，分布平均，這也是「月月配」組合能成立的原因。</li>
              <li>
                一年配兩次以上的個股變多：2026 年有 58 檔個股配了 2 次以上現金股利，2021 年是 36 檔；不過 96% 的個股仍然一年配一次。
              </li>
              <li>配股（股票股利）不多：2026 年個股的除權息中，有 137 次含股票股利。</li>
            </ul>
            <p className="mt-3">
              想看每個月有哪些股票除息，可以到 <Link href="/ex-dividend/2026-07" className={linkClass}>2026 年 7 月除權息一覽</Link>，
              或從 <Link href="/ex-dividend/upcoming" className={linkClass}>近期除權息</Link> 看接下來 30 天。
            </p>
          </Card>

          <Card id="yield">
            <H2>殖利率分布：中位數 3.12%</H2>
            <p className="mt-3">
              本文的殖利率 = 每次現金股利 ÷ 該次除息前的股價，同一年配多次就加總。用這個算法比較 2023 到 2026 年有配現金股利的個股：
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="py-2 pr-2" scope="col">年度</th>
                    <th className={thClass} scope="col">檔數</th>
                    <th className={thClass} scope="col">中位數</th>
                    <th className={thClass} scope="col">中間一半</th>
                    <th className={thClass} scope="col">5% 以上</th>
                    <th className="py-2 pl-2 text-right" scope="col">7% 以上</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {YIELD_BY_YEAR.map((row) => (
                    <tr key={row.year}>
                      <th className="py-2.5 pr-2 font-black text-slate-900" scope="row">
                        {row.year}
                        {row.year === 2026 ? "（1 – 11 月）" : ""}
                      </th>
                      <td className={tdClass}>{row.n}</td>
                      <td className={`${tdClass} font-black text-slate-900`}>{row.median}%</td>
                      <td className={tdClass}>
                        {row.p25}% – {row.p75}%
                      </td>
                      <td className={tdClass}>{row.over5}%</td>
                      <td className="py-2.5 pl-2 text-right">{row.over7}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-5 rounded-xl border border-slate-200 p-4">
              <p className="text-sm font-black text-slate-900">2026 年個股殖利率分布（檔數）</p>
              <Bars items={YIELD_BUCKETS} />
            </div>
            <ul className="mt-5 list-disc space-y-2 pl-5">
              <li>
                2026 年殖利率 5% 以上的有 341 檔（23.4%），7% 以上 75 檔，10% 以上 12 檔。
              </li>
              <li>
                股利本身增減各半：2025、2026 年都有配息的 1,409 檔個股中，2026 年現金股利比 2025 年多的有 607 檔（43%）、少的 636 檔（45%）、持平 166 檔（12%）。
              </li>
              <li>殖利率同時受股利和股價影響：同樣的股利，除息前股價越高，殖利率就越低，所以殖利率下降不一定代表股利變少。</li>
            </ul>

            <h3 className="mt-6 text-lg font-black text-slate-900">各產業殖利率中位數（上市公司）</h3>
            <p className="mt-2">只列 2026 年有配現金股利、檔數 15 檔以上的產業，產業別依臺灣證券交易所公司基本資料：</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="py-2 pr-2" scope="col">產業</th>
                    <th className={thClass} scope="col">檔數</th>
                    <th className="py-2 pl-2 text-right" scope="col">殖利率中位數</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INDUSTRY_YIELD.map(([industry, count, median]) => (
                    <tr key={industry}>
                      <th className="py-2 pr-2 font-bold text-slate-900" scope="row">{industry}</th>
                      <td className="px-2 py-2 text-right">{count}</td>
                      <td className="py-2 pl-2 text-right font-bold text-slate-900">{median.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4">
              建材營造（5.49%）、運動休閒（4.68%）、食品（4.22%）的中位數較高；半導體（1.43%）與電子零組件（1.67%）較低。產業中位數只是整體分布，同一產業內的個股差異仍然很大；個別標的的殖利率可以在 <Link href="/ranking/high-yield" className={linkClass}>高殖利率排行</Link> 查看。
            </p>
          </Card>

          <Card id="fill">
            <H2>填息表現：殖利率越高，填息越慢</H2>
            <p className="mt-3">
              <strong>填息</strong>是除息後，股價回到除息前一天的收盤價。本文以盤中最高價達到除息前收盤價當天為填息日，除息當天算第 1 天，以日曆天計算。
              為了公平比較，每年都只看 1 到 9 月除息、有現金股利的個股，讓 2026 年的事件至少有 60 天的觀察時間。
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="py-2 pr-2" scope="col">年度（1 – 9 月除息）</th>
                    <th className={thClass} scope="col">次數</th>
                    <th className={thClass} scope="col">7 天內填息</th>
                    <th className={thClass} scope="col">30 天內</th>
                    <th className="py-2 pl-2 text-right" scope="col">60 天內</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {FILL_BY_YEAR.map((row) => (
                    <tr key={row.year} className={row.year === 2026 ? "font-black text-slate-900" : ""}>
                      <th className="py-2.5 pr-2 font-black text-slate-900" scope="row">{row.year}</th>
                      <td className={tdClass}>{row.n}</td>
                      <td className={tdClass}>{row.d7}%</td>
                      <td className={tdClass}>{row.d30}%</td>
                      <td className="py-2.5 pl-2 text-right">{row.d60}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="mt-5 list-disc space-y-2 pl-5">
              <li>2026 年 7 天、30 天、60 天內的填息比例，都是 2022 年以來同期最高。</li>
              <li>已填息的個股，填息天數中位數是 2 天（2025 年同期是 6 天）。</li>
              <li>
                ETF：股票型 ETF 30 天內填息 82.6%（2025 年 78.2%）；債券 ETF 是 63.5%（2025 年 82.1%），比去年低。
              </li>
            </ul>

            <h3 className="mt-6 text-lg font-black text-slate-900">高殖利率的另一面：填息比例</h3>
            <p className="mt-2">
              把 2026 年 1 到 9 月個股的每一次除息，依「這次現金股利 ÷ 除息前股價」分組，看 60 天內填息的比例；並附上 2025 年同樣分組、一年內填息的比例：
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="py-2 pr-2" scope="col">單次殖利率</th>
                    <th className={thClass} scope="col">2026 次數</th>
                    <th className={thClass} scope="col">2026：60 天內填息</th>
                    <th className="py-2 pl-2 text-right" scope="col">2025：一年內填息</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {FILL_BY_YIELD.map((row) => (
                    <tr key={row.label}>
                      <th className="py-2.5 pr-2 font-black text-slate-900" scope="row">{row.label}</th>
                      <td className={tdClass}>{row.n}</td>
                      <td className={`${tdClass} font-black text-slate-900`}>{row.fill60}%</td>
                      <td className="py-2.5 pl-2 text-right">{row.fill365_2025}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4">
              這個結果有直接的原因：單次殖利率 7%，代表除息時股價扣掉 7%，要漲回 7% 以上才算填息；殖利率 2% 只要漲回 2%。
              所以挑高殖利率時，可以一併看它過去的填息紀錄——沒有填息的股利，等於是把自己的錢從股價移到現金，總資產並沒有增加。
            </p>
            <p className="mt-3">
              每檔股票的歷年填息天數，都可以在個股頁查到，例如 <StockLink code="2884" name="玉山金" />、<StockLink code="1215" name="卜蜂" />。
            </p>
          </Card>

          <Card id="stability">
            <H2>配息穩定度：787 檔 11 年每年配</H2>
            <p className="mt-3">
              存股看重的是「明年還會不會配」。uGoodly 的資料從 2016 年開始，算每檔個股截至 2026 年（含 12 月已公告的配息）連續配現金股利的年數：
            </p>
            <div className="mt-4 rounded-xl border border-slate-200 p-4">
              <p className="text-sm font-black text-slate-900">2026 年有配現金股利的 1,468 檔個股：連續配息年數</p>
              <Bars items={CONSECUTIVE_YEARS} />
            </div>
            <ul className="mt-5 list-disc space-y-2 pl-5">
              <li>787 檔（54%）在 2016 到 2026 年每年都配現金股利，是資料庫能回溯的最長紀錄。</li>
              <li>近 5 年（2022 – 2026）每年都配的有 1,139 檔；其中每年現金股利都不比前一年少的只有 127 檔。</li>
              <li>變動：2025 年有配、2026 年沒配的個股有 101 檔；2025 年沒配、2026 年恢復或首次配息的有 59 檔。</li>
            </ul>
            <p className="mt-3">
              想看目前連續配息年數最長的標的，可以到 <Link href="/ranking/consecutive-dividend" className={linkClass}>連續配息排行</Link>。
            </p>
            <Note>
              「每年」以除息日所在年度計算。少數公司改變配息頻率（例如從年配改為半年配），同一年度的股利合計可能因此增減，不一定代表獲利變化。
            </Note>
          </Card>

          <Card id="etf">
            <H2>高股息 ETF 觀察：頻率、配息來源與熱門 ETF</H2>
            <p className="mt-3">
              2026 年有配息的 ETF 中，股票型 115 檔、債券型 110 檔（含 12 月已公告）。其中 28 檔股票型 ETF 是 2026 年第一次配息，15 檔是主動式 ETF；債券型首次配息的有 14 檔。
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="py-2 pr-2" scope="col">配息頻率</th>
                    <th className={thClass} scope="col">股票型 ETF</th>
                    <th className="py-2 pl-2 text-right" scope="col">債券 ETF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ETF_FREQUENCY.map((row) => (
                    <tr key={row.label}>
                      <th className="py-2.5 pr-2 font-black text-slate-900" scope="row">{row.label}</th>
                      <td className={tdClass}>{row.equity}</td>
                      <td className="py-2.5 pl-2 text-right">{row.bond}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Note>單位：檔。配息頻率依 2025 年的配息次數判斷；配息紀錄還不滿一年、無法判斷頻率的歸在「紀錄未滿一年」。</Note>

            <h3 className="mt-6 text-lg font-black text-slate-900">股票型 ETF 的配息從哪裡來</h3>
            <p className="mt-2">
              ETF 公告收益分配時，會揭露這次配息來自哪些收益。2026 年 1 到 11 月有揭露組成的 394 次股票型 ETF 配息，平均 <strong>65.5% 來自資本利得</strong>、34.0% 來自股利，
              另有極少數含收益平準金。
            </p>
            <p className="mt-3">
              資本利得是 ETF 賣出持股實現的價差，金額和市場漲跌有關；股利則來自成分股配息。也就是說，股票型 ETF 的配息金額不像定存利息固定，市場表現不同的年份，可分配的收益也可能不同。
              最近一次配息的收益組成，可以在 ETF 的個股頁查看，例如 <StockLink code="00878" name="國泰永續高股息" />。
            </p>

            <h3 className="mt-6 text-lg font-black text-slate-900">熱門 ETF 的 2026 年配息</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="py-2 pr-2" scope="col">ETF</th>
                    <th className={thClass} scope="col">頻率</th>
                    <th className={thClass} scope="col">年初 → 最近一次配息</th>
                    <th className={thClass} scope="col">已公告合計</th>
                    <th className={thClass} scope="col">殖利率加總</th>
                    <th className="py-2 pl-2 text-right" scope="col">填息</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {POPULAR_ETFS.map((row) => (
                    <tr key={row.code}>
                      <th className="py-2.5 pr-2 text-left" scope="row">
                        <StockLink code={row.code} name={row.name} />
                      </th>
                      <td className={tdClass}>{row.freq}</td>
                      <td className={tdClass}>
                        {formatCash(row.first)} → {formatCash(row.last)} 元
                      </td>
                      <td className={tdClass}>{formatCash(row.annCash)} 元</td>
                      <td className={`${tdClass} font-black text-slate-900`}>{row.yieldSum.toFixed(2)}%</td>
                      <td className="py-2.5 pl-2 text-right">
                        {row.filled}/{row.done} 次
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Note>
              「已公告合計」是 2026 年已公告的每單位配息加總，12 月尚未公告金額的不含在內。「殖利率加總」只計算 11/30 以前除息的各次「配息 ÷ 除息前價格」。
              「填息」是 11/30 以前除息、已經填息的次數；未填息的仍在觀察中。各 ETF 的完整配息紀錄請點進個股頁。
            </Note>
            <p className="mt-4">
              從表中看得到一個共同現象：多檔高股息 ETF 年底的每單位配息比年初高，同時除息前價格也比年初高。例如 0056 的每次配息從 1 月的 0.866 元增加到 10 月的 1.72 元，
              除息前價格從 38.45 元變成 57.45 元；00878 從 0.42 元增加到 1.25 元。債券 ETF 的每次配息則相對固定，例如 00679B 四次都是 0.28 元。
            </p>
          </Card>

          <Card id="cashflow">
            <H2>存股現金流：入帳時間、月月配與稅費</H2>
            <h3 className="mt-3 text-lg font-black text-slate-900">除息後多久拿到錢</h3>
            <p className="mt-2">
              依 uGoodly 統計，個股從除息日到現金股利發放日的中位數是 28 天，ETF 是 24 天。詳細的天數分布與實領金額試算，請見
              <Link href="/knowledge/dividend-pay-date" className={`mx-1 ${linkClass}`}>股利什麼時候入帳</Link>。
            </p>

            <h3 className="mt-6 text-lg font-black text-slate-900">月月配怎麼組</h3>
            <p className="mt-2">
              36 檔季配股票型 ETF 中，有 29 檔 2026 年的除息月份固定在其中一組：1、4、7、10 月有 12 檔，2、5、8、11 月有 7 檔，3、6、9、12 月有 10 檔；
              另外 7 檔 2026 年的除息月份不只落在一組。三組的月份互相錯開，合起來每個月都有除息。以熱門 ETF 為例，分屬三組的有：
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                1、4、7、10 月：<StockLink code="0056" name="元大高股息" />
              </li>
              <li>
                2、5、8、11 月：<StockLink code="00878" name="國泰永續高股息" />
              </li>
              <li>
                3、6、9、12 月：<StockLink code="00919" name="群益台灣精選高息" />、<StockLink code="00713" name="元大台灣高息低波" />
              </li>
            </ul>
            <p className="mt-3">
              這只是除息月份的排列方式，不是投資組合建議；各 ETF 的成分股、配息來源與費用都不同。把持股加入 uGoodly 自選後，可以用
              <Link href="/" className={`mx-1 ${linkClass}`}>股利日曆</Link>
              看每個月的入帳，或一鍵訂閱到手機行事曆。
            </p>

            <h3 className="mt-6 text-lg font-black text-slate-900">要注意的扣款與稅</h3>
            <ul className="mt-2 list-disc space-y-2 pl-5">
              <li>
                <strong>二代健保補充保費：</strong>單次股利所得達 2 萬元時，依 2.11% 扣繳。月配或季配可以把單次金額拆小，但年度總股利不變。
              </li>
              <li>
                <strong>股利所得稅：</strong>申報時可選「合併計稅」（股利併入綜合所得，可按 8.5% 計算抵減稅額，每戶上限 8 萬元）或「分開計稅」（單一稅率 28%），擇一有利的方式。
                實際規定以財政部最新公告為準。
              </li>
            </ul>
          </Card>

          <Card id="screen">
            <H2>2027 存股觀察：3 個條件篩出 112 檔</H2>
            <p className="mt-3">
              本文不推薦個股，而是公開一組只看「過去配息紀錄」的條件，讓你用同樣的標準檢查自己的名單：
            </p>
            <ol className="mt-3 space-y-2">
              {SCREEN_FUNNEL.map((step) => (
                <li key={step.label} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-4 py-2.5">
                  <span>{step.label}</span>
                  <span className="shrink-0 font-black text-slate-900">{step.count} 檔</span>
                </li>
              ))}
            </ol>
            <p className="mt-4">
              三個條件分別對應存股最常關心的事：<strong>會不會繼續配</strong>（連續配息）、<strong>配得多不多</strong>（殖利率）、<strong>配完股價回不回得來</strong>（填息紀錄）。
              條件可以依自己的需求調整，例如把殖利率門檻改成 5%，或要求填息天數更短，可以到
              <Link href="/screener" className={`mx-1 ${linkClass}`}>存股選股器</Link>
              自己篩。
            </p>
            <details className="mt-5 rounded-xl border border-slate-200 p-4">
              <summary className="cursor-pointer font-black text-slate-900">展開 112 檔符合歷史紀錄條件的個股（依代號排序）</summary>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left text-xs sm:text-sm">
                  <thead className="border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th className="py-2 pr-2" scope="col">個股</th>
                      <th className={thClass} scope="col">2026 殖利率</th>
                      <th className="py-2 pl-2 text-right" scope="col">近 5 年填息天數中位數</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {SCREEN_RESULTS.map((row) => (
                      <tr key={row.code}>
                        <th className="py-2 pr-2 text-left" scope="row">
                          <StockLink code={row.code} name={row.name} />
                        </th>
                        <td className="px-2 py-2 text-right">{row.yield.toFixed(2)}%</td>
                        <td className="py-2 pl-2 text-right">{row.fillMedian} 天</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
            <ul className="mt-5 list-disc space-y-2 pl-5">
              <li>這份名單只反映 2016 到 2026 年的配息與填息紀錄，沒有考慮獲利、配發率、負債與股價評價。</li>
              <li>名單中填息天數的差距很大，從 1 天到 200 天以上都有；同樣符合條件，股價回復的速度並不相同。</li>
              <li>
                2027 年的除息日陸續公告後，可以到 <Link href="/ex-dividend/2027-01" className={linkClass}>2027 年 1 月除權息</Link> 與各月份頁面查看。
              </li>
            </ul>
          </Card>

          <Card id="method">
            <H2>資料說明與限制</H2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7">
              <li>資料來源：uGoodly 資料庫，資料參考臺灣證券交易所、證券櫃檯買賣中心與公開資訊觀測站；產業別依臺灣證券交易所上市公司基本資料。</li>
              <li>統計期間：除息日 2026 年 1 月 1 日到 11 月 30 日（另有註明者除外），2026 年 12 月 3 日計算。</li>
              <li>分類：個股是 4 碼普通股；代號 00 開頭、字尾 B 或 D 的歸為債券 ETF，其餘 00 開頭的歸為股票型 ETF（含主動式與平衡型）；特別股、存託憑證等不列入。</li>
              <li>殖利率：每次現金股利 ÷ 該次除息前股價，同一年多次配息加總。不含股票股利。</li>
              <li>填息：盤中最高價達到除息前一日收盤價，除息當天算第 1 天，以日曆天計算；超過一年未回到該價格視為未填息。</li>
              <li>資料庫的紀錄從 2016 年開始，以目前掛牌的標的為主，已下市的公司可能未收錄，長期統計會偏向存續下來的公司。</li>
              <li>統計時排除了少數日期明顯異常或重複的紀錄。</li>
              <li>12/14 更新：補入只配股的除權事件、ETF 除息日改依官方資料，相關次數與比率已重新計算。</li>
              <li>
                本文不涵蓋每股盈餘、配發率、含息總報酬與財務體質；完整的計算方式見
                <Link href="/methodology" className={`ml-1 ${linkClass}`}>資料來源與計算方法</Link>。
              </li>
            </ul>
          </Card>

          <Card id="faq">
            <H2>常見問題</H2>
            <dl className="mt-4 space-y-5">
              {FAQS.map((item) => (
                <div key={item.q}>
                  <dt className="font-black text-slate-900">{item.q}</dt>
                  <dd className="mt-1">{item.a}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-amber-950">
            本文整理公開的除權息資料與歷史統計，不構成投資建議，也不推薦任何個股或 ETF。過去的配息與填息紀錄不代表未來表現；投資前請自行評估，並以公司與投信公告為準。
          </aside>
        </div>
      </article>
    </main>
  );
}
