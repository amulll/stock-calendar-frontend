// A published event's dividend and reference price must stay on the same
// per-share basis: the announced per-share dividend divided by the official,
// unadjusted close before the ex-date. A price that is not verified
// (reference_price_status "review_required") may be split-adjusted, so no
// yield is calculated from it; pages show 待核對 instead.
export const REFERENCE_PRICE_REVIEW_REQUIRED = "review_required";

export function isReferencePriceUnverified(item) {
  return item?.reference_price_status === REFERENCE_PRICE_REVIEW_REQUIRED;
}

export function getEventYield(item) {
  if (isReferencePriceUnverified(item) || item?.reference_price_status === "missing") return null;
  const cash = Number(item?.cash_dividend || 0);
  const referencePrice = Number(item?.stock_price || 0);
  if (cash <= 0 || referencePrice <= 0) return null;
  return (cash / referencePrice) * 100;
}

// 年度每股配息：先把每筆換成現行股數（adjusted_cash_dividend）再加總。
// 任一筆缺少換算資料（例如股份換發資料涵蓋期之前）時退回原公告值加總，並回傳 basis "announced"。
export function sumCashByShareBasis(items) {
  const list = items || [];
  const allAdjusted = list.every(
    (item) => item?.adjusted_cash_dividend !== null && item?.adjusted_cash_dividend !== undefined
  );
  const total = list.reduce(
    (sum, item) =>
      sum + Number((allAdjusted ? item.adjusted_cash_dividend : item?.cash_dividend) || 0),
    0
  );
  const converted =
    allAdjusted && list.some((item) => Number(item?.share_basis_factor ?? 1) !== 1);
  return { total, basis: allAdjusted ? "current_shares" : "announced", converted };
}

// 持股試算用的每股金額：現行股數基準，缺換算資料時用原公告值。
export function currentShareCash(item) {
  const adjusted = item?.adjusted_cash_dividend;
  return Number((adjusted !== null && adjusted !== undefined ? adjusted : item?.cash_dividend) || 0);
}
