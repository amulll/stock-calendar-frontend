import Link from "next/link";

import { shortDateWithWeekday } from "../lib/upcomingDividends.mjs";

const amountFormatter = new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 4 });

export const ESTIMATED_SECTION_ID = "etf-estimates";

// 「ETF 預估配息金額」區塊：rows 需先用 pickEstimatedUpcoming 篩選、排序。
// showLastBuy：近期除權息頁的資料有 last_buy_date；月份頁沒有，不顯示該欄。
export default function EstimatedEtfSection({ rows, showLastBuy = false }) {
  if (!rows || rows.length === 0) return null;

  return (
    <section
      id={ESTIMATED_SECTION_ID}
      className="mt-4 scroll-mt-4 overflow-hidden rounded-xl border border-amber-200 bg-white"
      aria-labelledby={`${ESTIMATED_SECTION_ID}-title`}
    >
      <div className="border-b border-amber-200 bg-amber-50 px-4 py-3">
        <h2 id={`${ESTIMATED_SECTION_ID}-title`} className="text-base font-black text-slate-900">
          ETF 預估配息金額（投信已公告）
          <span className="ml-2 text-xs font-bold text-slate-500">{rows.length} 檔</span>
        </h2>
        <p className="mt-1 text-xs leading-6 text-slate-600">
          投信在收益評價日後先公告每單位「預估」配發金額，通常在除息前約兩週；實際金額於除息前幾天公告，本站會在官方資料更新後改為實際金額。預估值可能和實際金額不同。
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-slate-100 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-2" scope="col">ETF</th>
              <th className="px-3 py-2 text-right" scope="col">預估現金股利</th>
              <th className="px-3 py-2" scope="col">除息日</th>
              {showLastBuy && (
                <th className="px-3 py-2" scope="col">最後買進日</th>
              )}
              <th className="px-4 py-2 text-right" scope="col">發放日</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={`${row.stock_code}-${row.ex_date}`} className="hover:bg-slate-50">
                <th className="px-4 py-2.5" scope="row">
                  <Link
                    href={`/stock/${row.stock_code}`}
                    className="group inline-flex items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    <span className="font-mono font-black text-slate-900 group-hover:text-blue-700">{row.stock_code}</span>
                    <span className="font-medium text-slate-600 group-hover:text-blue-700">{row.stock_name || "—"}</span>
                  </Link>
                </th>
                {/* 金額放第二欄：手機橫向捲動前就看得到 */}
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-bold text-slate-900">
                  {amountFormatter.format(Number(row.cash_dividend))} 元
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-slate-700">
                  {shortDateWithWeekday(String(row.ex_date).slice(0, 10))}
                </td>
                {showLastBuy && (
                  <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">
                    {row.last_buy_date
                      ? `${shortDateWithWeekday(String(row.last_buy_date).slice(0, 10))}${
                          row.last_buy_date_status === "official_twse" ? "" : "（預估）"
                        }`
                      : "—"}
                  </td>
                )}
                <td className="whitespace-nowrap px-4 py-2.5 text-right text-slate-600">
                  {row.pay_date ? shortDateWithWeekday(String(row.pay_date).slice(0, 10)) : "未公告"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
