import { isEstimatedAmount } from "../lib/dividendEvent";

export const ESTIMATE_TITLE = "投信公告的預估金額，實際金額公告後更新";

// 金額旁的「預估」小標籤；不是預估金額時不輸出
export default function EstimateTag({ item, className = "" }) {
  if (!isEstimatedAmount(item)) return null;
  return (
    <span
      title={ESTIMATE_TITLE}
      className={`inline-block whitespace-nowrap rounded bg-amber-100 px-1 py-px align-middle text-[10px] font-bold leading-tight text-amber-800 ${className}`}
    >
      預估
    </span>
  );
}
