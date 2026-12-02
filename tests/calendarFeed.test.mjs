import test from "node:test";
import assert from "node:assert/strict";

import {
  MAX_FEED_CODES,
  buildCalendarFeedUrl,
  googleCalendarSubscribeUrl,
  webcalUrl,
} from "../lib/calendarFeed.mjs";

const ORIGIN = "https://ugoodly.com";

test("builds a deduped, uppercased feed URL", () => {
  const feed = buildCalendarFeedUrl(ORIGIN, ["2330", " 0056 ", "00400a", "2330", ""]);
  assert.equal(feed.url, "https://ugoodly.com/api/proxy/api/calendar.ics?codes=2330,0056,00400A");
  assert.equal(feed.count, 3);
  assert.equal(feed.truncated, false);
});

test("caps the list at the backend limit and reports truncation", () => {
  const codes = Array.from({ length: MAX_FEED_CODES + 5 }, (_, index) => String(1000 + index));
  const feed = buildCalendarFeedUrl(ORIGIN, codes);
  assert.equal(feed.count, MAX_FEED_CODES);
  assert.equal(feed.truncated, true);
  assert.equal(feed.url.split("codes=")[1].split(",").length, MAX_FEED_CODES);
});

test("empty input yields no URL", () => {
  assert.deepEqual(buildCalendarFeedUrl(ORIGIN, []), { url: "", count: 0, truncated: false });
  assert.deepEqual(buildCalendarFeedUrl(ORIGIN, null), { url: "", count: 0, truncated: false });
});

test("webcal and Google subscribe links", () => {
  const url = "https://ugoodly.com/api/proxy/api/calendar.ics?codes=2330,0056";
  assert.equal(webcalUrl(url), "webcal://ugoodly.com/api/proxy/api/calendar.ics?codes=2330,0056");
  assert.equal(
    googleCalendarSubscribeUrl(url),
    "https://calendar.google.com/calendar/r?cid=webcal%3A%2F%2Fugoodly.com%2Fapi%2Fproxy%2Fapi%2Fcalendar.ics%3Fcodes%3D2330%2C0056"
  );
});
