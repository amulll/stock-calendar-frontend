// app/data-terms/page.js
// 資料使用條款：個股頁 Dataset 結構化資料的 license 指向本頁（Search Console 提醒 license 欄位未填）。

import Link from "next/link";

import BreadcrumbJsonLd from "../../components/BreadcrumbJsonLd";

const PAGE_URL = "https://ugoodly.com/data-terms";
const UPDATED_AT = "2026-12-02";

export const metadata = {
  title: "資料使用條款 - uGoodly 股利日曆",
  description:
    "uGoodly 股利資料的使用條款：個人、教學、新聞與研究用途可引用少量資料並註明出處；大量或自動化擷取、重新發布整份資料或商業使用，請先取得同意。",
  alternates: { canonical: PAGE_URL },
};

export default function DataTermsPage() {
  return (
    <main className="mx-auto my-6 max-w-4xl px-4 md:my-8 md:px-8">
      <BreadcrumbJsonLd items={[{ name: "資料使用條款", path: "/data-terms" }]} />
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <p className="mb-3 text-[10px] font-black uppercase tracking-[0.18em] text-slate-500">法律聲明</p>
        <h1 className="mb-2 text-3xl font-black tracking-tight text-slate-950">資料使用條款</h1>
        <p className="mb-6 text-xs text-slate-500">最後更新：{UPDATED_AT}</p>

        <div className="space-y-6 leading-relaxed text-slate-600">
          <section>
            <h2 className="mb-2 text-lg font-black tracking-tight text-slate-800">1. 適用範圍</h2>
            <p>
              本條款適用於「uGoodly」（以下簡稱本網站）頁面上呈現的資料，包含除權息日期、股利金額、發放日、最後買進日、殖利率、填息研究、排行與選股表等整理及計算結果。
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-black tracking-tight text-slate-800">2. 原始資料來源</h2>
            <p>
              原始資料來自台灣證券交易所、證券櫃檯買賣中心與公開資訊觀測站，依各來源公告的使用規範（例如政府資料開放授權條款）使用。本條款不影響原始資料的任何權利；如需原始資料，請直接向各來源取得。
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-black tracking-tight text-slate-800">3. 可以這樣使用</h2>
            <p>
              個人、教學、新聞報導或研究用途，可以引用少量資料（例如單一股票的配息紀錄，或某個月份清單中的部分內容），請同時：
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>註明「資料來源：uGoodly（https://ugoodly.com）」，網路上的引用請附上連結；</li>
              <li>一併註明原始資料來源（證交所、櫃買中心或公開資訊觀測站）；</li>
              <li>不要改變數字的意思，或暗示本網站推薦、背書任何投資。</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-black tracking-tight text-slate-800">4. 需要先取得同意</h2>
            <p>以下用途請先來信取得書面同意：</p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>以程式、爬蟲或其他自動化方式大量擷取本網站資料；</li>
              <li>重新發布整份或大部分資料，或據以建立資料庫、鏡像網站；</li>
              <li>將本網站資料用於商業產品、付費服務或廣告用途。</li>
            </ul>
            <p className="mt-2">
              聯絡信箱：
              <a href="mailto:contact@ugoodly.com" className="font-bold text-blue-700 hover:underline">
                contact@ugoodly.com
              </a>
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-black tracking-tight text-slate-800">5. 不提供保證</h2>
            <p>
              本網站資料僅供參考，不保證完整、正確或即時，也不構成投資建議，詳見
              <Link href="/disclaimer" className="mx-1 font-bold text-blue-700 hover:underline">
                免責聲明
              </Link>
              與
              <Link href="/methodology" className="mx-1 font-bold text-blue-700 hover:underline">
                資料來源與計算方法
              </Link>
              。
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-black tracking-tight text-slate-800">6. 條款更新</h2>
            <p>本網站可能修訂本條款，修訂後以本頁公布的最新版本為準。</p>
          </section>
        </div>
      </article>
    </main>
  );
}
