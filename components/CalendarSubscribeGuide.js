"use client";

import { useEffect, useId, useState } from "react";
import { CalendarDays, Copy, X } from "lucide-react";

import { trackEvent } from "../lib/analytics";
import { buildCalendarFeedUrl, googleCalendarSubscribeUrl, webcalUrl } from "../lib/calendarFeed.mjs";

// 訂閱說明＋一鍵加入。codes 由呼叫端傳入（自選股清單或單一個股），清單變動時連結會跟著更新。
// isWatchlist：訂閱的是整份自選股時顯示「自選股變動後要重新訂閱」的提醒。
export default function CalendarSubscribeGuide({
  onClose,
  codes,
  isWatchlist = true,
  title = "連結已複製，接著加入行事曆",
  source = "guide",
}) {
  const titleId = useId();
  const [origin, setOrigin] = useState("");
  const [copyState, setCopyState] = useState("idle");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const feed = origin ? buildCalendarFeedUrl(origin, codes) : null;
  const ready = Boolean(feed?.url);

  const copyLink = async () => {
    if (!ready) return;
    try {
      await navigator.clipboard.writeText(feed.url);
      setCopyState("copied");
      trackEvent("calendar_subscribe", { source, result: "copied" });
    } catch {
      setCopyState("failed");
    }
  };

  const buttonClass =
    "inline-flex min-h-11 flex-1 items-center justify-center rounded-lg px-3 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400";

  return (
    <section
      className="mt-3 max-h-[60vh] overflow-y-auto rounded-lg border border-blue-200 bg-blue-50 p-3 text-left"
      role="region"
      aria-labelledby={titleId}
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <CalendarDays className="flex-shrink-0 text-blue-600" size={18} aria-hidden="true" />
          <h3 id={titleId} className="text-sm font-bold text-slate-800">
            {title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-m-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-blue-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          aria-label="關閉行事曆訂閱教學"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {ready ? (
        <>
          <p className="mt-2 text-xs leading-5 text-slate-700">
            除息日、股利入帳日會出現在你的行事曆，資料更新時自動同步。
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a
              href={googleCalendarSubscribeUrl(feed.url)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("calendar_subscribe", { source, result: "google" })}
              className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
            >
              加入 Google 日曆
            </a>
            <a
              href={webcalUrl(feed.url)}
              onClick={() => trackEvent("calendar_subscribe", { source, result: "apple" })}
              className={`${buttonClass} border border-blue-200 bg-white text-blue-700 hover:bg-blue-100`}
            >
              加入 Apple 日曆
            </a>
          </div>
          <div className="mt-3 border-t border-blue-200 pt-2">
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex min-h-11 items-center gap-1 rounded text-xs font-bold text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <Copy size={14} aria-hidden="true" />
              {copyState === "copied" ? "已複製訂閱連結" : "其他行事曆：複製訂閱連結"}
            </button>
            {copyState === "failed" && (
              <p className="mt-1 break-all text-[11px] leading-5 text-slate-600" role="status">
                無法自動複製，請手動複製這個連結：{feed.url}
              </p>
            )}
            <ol className="mt-1 space-y-1 text-xs leading-5 text-slate-700">
              <li><strong>Google 行事曆（電腦版）：</strong>其他日曆旁的「＋」→「透過網址」→ 貼上連結。</li>
              <li><strong>Apple 行事曆：</strong>新增行事曆 →「加入訂閱行事曆」→ 貼上連結。</li>
            </ol>
          </div>
          <ul className="mt-2 space-y-1 border-t border-blue-200 pt-2 text-[11px] leading-5 text-slate-600">
            {isWatchlist && (
              <li>訂閱的是目前這 {feed.count} 檔自選股；之後新增或移除自選股，請重新訂閱一次。</li>
            )}
            {feed.truncated && <li>一次最多訂閱 60 檔，超過的部分不會出現在行事曆。</li>}
            <li>請用「訂閱」才會自動同步；直接下載或匯入 .ics 只會加入當下的一次性內容。</li>
          </ul>
        </>
      ) : (
        <p className="mt-2 text-xs leading-5 text-slate-700">
          {origin ? "請先加入至少一檔自選股，再訂閱。" : "正在準備訂閱連結…"}
        </p>
      )}
    </section>
  );
}
