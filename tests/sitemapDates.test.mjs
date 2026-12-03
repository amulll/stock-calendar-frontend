import test from "node:test";
import assert from "node:assert/strict";

import {
  STOCK_PAGE_REVISED_AT,
  latestDate,
  staticPageLastModified,
  stockPageLastModified,
} from "../lib/sitemapDates.mjs";

test("latestDate picks the newest valid date and ignores invalid values", () => {
  assert.equal(
    latestDate("2026-11-27T01:00:00Z", null, "not-a-date", "2026-12-01T00:00:00Z").toISOString(),
    "2026-12-01T00:00:00.000Z"
  );
  assert.equal(latestDate(null, undefined, ""), undefined);
});

test("stock pages use the template revision date until dividend data changes later", () => {
  const revised = new Date(STOCK_PAGE_REVISED_AT).toISOString();
  assert.equal(stockPageLastModified(null).toISOString(), revised);
  assert.equal(stockPageLastModified("2026-11-27T01:00:00Z").toISOString(), revised);
  assert.equal(stockPageLastModified("2026-12-20T03:00:00Z").toISOString(), "2026-12-20T03:00:00.000Z");
});

test("only listed static pages get a lastmod", () => {
  assert.equal(staticPageLastModified("/knowledge/dividend-pay-date").toISOString(), "2026-12-01T16:00:00.000Z");
  assert.equal(staticPageLastModified("/").toISOString(), "2026-11-29T16:00:00.000Z");
  assert.equal(staticPageLastModified("/screener"), undefined);
});
