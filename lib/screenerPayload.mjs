// /screener 會把全市場約 1,900 筆資料序列化進 Next.js 的 RSC payload（client 端要全量搜尋、篩選、排序）。
// 原本整份後端物件直接傳，每筆重複 23 個欄位名稱，HTML 約 1.37 MB。
// 這裡改成：只傳 client 實際讀取的欄位、欄位名稱只出現一次、值用陣列；兩個「更新至」日期先在伺服器端算好。

// ScreenerClient.js、lib/screenerYield.mjs、lib/dividendPresentation.mjs 讀取的欄位（排序 key 也都在內）
export const SCREENER_CLIENT_FIELDS = [
  "stock_code",
  "stock_name",
  "market_type",
  "daily_price",
  "annual_yield",
  "annual_yield_status",
  "next_pay_date",
  "fill_rate",
  "evaluated_fill_events",
  "successful_fill_events",
  "total_ex_events",
  "consecutive_years",
  "frequency",
  "has_upcoming_ex",
];

function latest(rows, field) {
  return rows.reduce((result, row) => (row?.[field] > result ? row[field] : result), "");
}

export function packScreenerRows(rows) {
  const list = Array.isArray(rows) ? rows : [];
  return {
    fields: SCREENER_CLIENT_FIELDS,
    rows: list.map((row) => SCREENER_CLIENT_FIELDS.map((field) => (row?.[field] === undefined ? null : row[field]))),
    priceUpdatedAt: latest(list, "price_updated_at"),
    dividendMaintainedAt: latest(list, "data_maintained_at"),
  };
}

export function unpackScreenerRows(packed) {
  const fields = Array.isArray(packed?.fields) ? packed.fields : [];
  return (Array.isArray(packed?.rows) ? packed.rows : []).map((values) =>
    Object.fromEntries(fields.map((field, index) => [field, values[index]]))
  );
}
