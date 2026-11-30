import { NextResponse } from "next/server";

// 個股代號一律大寫（例如 00400A）。使用者常打小寫，後端查無資料會變成 noindex 的空頁。
// 在 middleware 轉址才能回真正的 308：頁面內的 permanentRedirect() 會因 app/loading.js 先串流而變成 200 + meta refresh。
export function middleware(request) {
  const { pathname, search } = request.nextUrl;
  const match = /^\/stock\/([^/]+)$/.exec(pathname);
  if (!match) return NextResponse.next();
  const upper = match[1].toUpperCase();
  // 台股代號都是數字開頭的 4～8 碼英數字（0050、00400A、2887Z1、910322…）。
  // 格式不符直接回真正的 404：個股頁是 ISR，否則每個掃描用的亂碼網址都會在快取裡多存一頁（且因 loading.js 串流會回 200）。
  if (!VALID_CODE.test(upper)) {
    return new NextResponse("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  if (upper === match[1]) return NextResponse.next();
  // 前端在 Caddy 後面，nextUrl 的主機與協定可能是內網位址；改用代理轉送的標頭組出對外網址。
  // （Next 14 middleware 不接受相對路徑的 Location，會回 500）
  // 主機只接受白名單，避免偽造的 X-Forwarded-Host 讓轉址指向其他網域。
  return NextResponse.redirect(`${publicOrigin(request)}/stock/${upper}${search}`, 308);
}

const VALID_CODE = /^[0-9][0-9A-Z]{3,7}$/;
const PUBLIC_ORIGIN = "https://ugoodly.com";
const ALLOWED_HOST = /^(www\.)?ugoodly\.com$|^(localhost|127\.0\.0\.1)(:\d+)?$/;

function firstValue(value) {
  return (value || "").split(",")[0].trim().toLowerCase();
}

function publicOrigin(request) {
  const headers = request.headers;
  const host = firstValue(headers.get("x-forwarded-host") || headers.get("host"));
  if (!ALLOWED_HOST.test(host)) return PUBLIC_ORIGIN;
  if (host.endsWith("ugoodly.com")) return `https://${host}`;
  const proto = firstValue(headers.get("x-forwarded-proto")) === "https" ? "https" : "http";
  return `${proto}://${host}`;
}

export const config = {
  // "/stock/:id" 在 Next 14.1 會編成只比對 /stock 的正規式，改用 :path*，單段檢查交給上方正規式
  matcher: "/stock/:path*",
};
