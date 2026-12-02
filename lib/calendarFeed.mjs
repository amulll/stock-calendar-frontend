// 日曆訂閱網址：後端 /api/calendar.ics 經前端 /api/proxy 轉送（proxy 會補上 service token）。
// 後端 parse_codes 去重後最多取 60 檔，超過會靜默截斷，這裡先截斷並回報給介面提示。

export const MAX_FEED_CODES = 60;

export function buildCalendarFeedUrl(origin, codes) {
  const unique = [];
  for (const code of Array.isArray(codes) ? codes : []) {
    const value = String(code || "").trim().toUpperCase();
    if (value && !unique.includes(value)) unique.push(value);
  }
  const used = unique.slice(0, MAX_FEED_CODES);
  return {
    url: used.length ? `${origin}/api/proxy/api/calendar.ics?codes=${used.join(",")}` : "",
    count: used.length,
    truncated: unique.length > MAX_FEED_CODES,
  };
}

// iPhone／Mac 點 webcal:// 會直接開啟行事曆的「訂閱」流程
export function webcalUrl(feedUrl) {
  return String(feedUrl || "").replace(/^https?:\/\//, "webcal://");
}

// Google 日曆「透過網址新增」：cid 帶入 webcal 網址
export function googleCalendarSubscribeUrl(feedUrl) {
  return `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl(feedUrl))}`;
}
