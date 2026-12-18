"""年度存股回顧文章的統計腳本（/knowledge/<year>-dividend-investing-review）。

只用 Python 標準函式庫。資料來自 uGoodly 公開 API 與 TWSE OpenAPI，不連資料庫。

    python scripts/annual-review/annual_review.py fetch --data <DIR> --year 2026
    python scripts/annual-review/annual_review.py stats --data <DIR> --year 2026 --cut 2026-11-30
    python scripts/annual-review/annual_review.py etf   --data <DIR> --year 2026 --cut 2026-11-30
    python scripts/annual-review/annual_review.py review-data --data <DIR> --year 2026 --cut 2026-11-30 --out <reviewData.mjs>

<DIR> 放在 repo 外（約 25 MB）。數字寫進文章前，先比對上一次的輸出，差異要能說明原因。
"""

import argparse
import collections
import datetime as dt
import io
import json
import os
import re
import sys
import time
import urllib.request

SITE = "https://ugoodly.com/api/proxy/api"
TWSE_BASIC_URL = "https://openapi.twse.com.tw/v1/opendata/t187ap03_L"
FIRST_YEAR = 2012
USER_AGENT = "uGoodly-annual-review/1.0"
POPULAR_ETFS = [
    "0050", "0056", "00878", "00919", "00929", "00713", "00940", "00939", "00934", "00915",
    "00918", "00679B", "00687B", "00720B", "00772B", "00937B",
]
INDUSTRY = {
    "01": "水泥", "02": "食品", "03": "塑膠", "04": "紡織纖維", "05": "電機機械", "06": "電器電纜",
    "08": "玻璃陶瓷", "09": "造紙", "10": "鋼鐵", "11": "橡膠", "12": "汽車", "14": "建材營造",
    "15": "航運", "16": "觀光餐旅", "17": "金融保險", "18": "貿易百貨", "20": "其他", "21": "化學",
    "22": "生技醫療", "23": "油電燃氣", "24": "半導體", "25": "電腦及週邊設備", "26": "光電",
    "27": "通信網路", "28": "電子零組件", "29": "電子通路", "30": "資訊服務", "31": "其他電子",
}


# ---------- 共用 ----------

def kind(code):
    """個股＝4 碼普通股；00 開頭字尾 B/D＝債券 ETF；其餘 00 開頭＝股票型 ETF。"""
    if re.fullmatch(r"00\d{2,4}[BD]", code):
        return "bond_etf"
    if re.fullmatch(r"00\d{2,4}[A-Z]?", code):
        return "etf"
    if re.fullmatch(r"[1-9]\d{3}", code):
        return "stock"
    return "other"


def q(values, p):
    """取分位數（最近位置，Python round 的四捨六入五成雙；已發表數字依此計算）。"""
    values = sorted(values)
    if not values:
        return None
    return values[min(len(values) - 1, int(round(p * (len(values) - 1))))]


def pct(a, b):
    return f"{a}/{b} ({a / b * 100:.1f}%)" if b else f"{a}/0"


def get_json(url):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


def load(data_dir, name):
    with open(os.path.join(data_dir, name), encoding="utf-8") as f:
        return json.load(f)


def clean_rows(rows):
    """排除日期明顯異常或重複的紀錄，回傳 (保留, 排除)。

    - 發放日早於除息日或晚於 100 天以上。
    - 同一代號同一發放日有多筆：保留有現金股利、除息日較早的那筆。
    """
    def gap(r):
        return (dt.date.fromisoformat(r["pay_date"][:10]) - dt.date.fromisoformat(r["ex_date"][:10])).days

    bad = {r["id"] for r in rows if r["pay_date"] and not (0 <= gap(r) <= 100)}
    groups = collections.defaultdict(list)
    for r in rows:
        if r["pay_date"] and r["id"] not in bad:
            groups[(r["stock_code"], r["pay_date"][:10])].append(r)
    for group in groups.values():
        if len(group) > 1:
            group = sorted(group, key=lambda r: (-(float(r["cash_dividend"] or 0) > 0), r["ex_date"]))
            bad.update(r["id"] for r in group[1:])
    return [r for r in rows if r["id"] not in bad], [r for r in rows if r["id"] in bad]


def load_rows(data_dir):
    rows, removed = clean_rows(load(data_dir, "all_div.json"))
    print(f"資料 {len(rows) + len(removed)} 筆，排除 {len(removed)} 筆", file=sys.stderr)
    for r in removed:
        print("  排除", r["id"], r["stock_code"], r["ex_date"][:10], (r["pay_date"] or "")[:10], file=sys.stderr)
    # 參考價尚未核對到官方除權息前收盤價（可能是拆股回溯價）時，當作缺參考價，不計算殖利率。
    unverified = 0
    for r in rows:
        if r.get("reference_price_status") == "review_required":
            r["stock_price"] = None
            unverified += 1
    print(f"參考價待核對 {unverified} 筆（不計殖利率）", file=sys.stderr)
    return rows


def cash_current_shares(r):
    """年度加總用：按現行股數換算的每股現金股利；API 沒有換算值時用原公告值。"""
    adjusted = r.get("adjusted_cash_dividend")
    return float(adjusted if adjusted is not None else (r.get("cash_dividend") or 0))


# ---------- fetch ----------

def cmd_fetch(args):
    os.makedirs(args.data, exist_ok=True)
    out = []
    for year in range(FIRST_YEAR, args.year + 1):
        for month in range(1, 13):
            for attempt in range(3):
                try:
                    rows = get_json(f"{SITE}/dividends/by-ex-month?year={year}&month={month}")
                    break
                except Exception as exc:  # 被限流或暫時失敗：等一下再試
                    if attempt == 2:
                        raise SystemExit(f"{year}-{month:02d} 抓取失敗：{exc}")
                    time.sleep(20)
            out.extend(rows)
            time.sleep(2.2)  # 公開 API 每分鐘 30 次
    with open(os.path.join(args.data, "all_div.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False)
    with open(os.path.join(args.data, "screener.json"), "w", encoding="utf-8") as f:
        json.dump(get_json(f"{SITE}/screener"), f, ensure_ascii=False)
    with open(os.path.join(args.data, "basic_L.json"), "w", encoding="utf-8") as f:
        json.dump(get_json(TWSE_BASIC_URL), f, ensure_ascii=False)
    print("rows", len(out))


# ---------- stats（個股與整體）----------

def cmd_stats(args):
    year, cut = args.year, args.cut
    fill_cut = dt.date(year, *map(int, args.fill_cut.split("-")))
    rows = load_rows(args.data)
    for r in rows:
        r["d"] = dt.date.fromisoformat(r["ex_date"][:10])
        r["k"] = kind(r["stock_code"])
        r["cash"] = float(r.get("cash_dividend") or 0)
        r["sd"] = float(r.get("stock_dividend") or 0)
        p = r.get("stock_price")
        r["px"] = float(p) if p else 0

    in_year = [r for r in rows if r["d"].year == year and r["d"] <= cut]
    later = [r for r in rows if r["d"].year == year and r["d"] > cut]
    print(f"== 1 全景 ({year}/1/1-{cut.month}/{cut.day})")
    for k in ["stock", "etf", "bond_etf", "other"]:
        ev = [r for r in in_year if r["k"] == k]
        print(k, "events", len(ev), "codes", len({r["stock_code"] for r in ev}))
    print("total events", len(in_year), "codes", len({r["stock_code"] for r in in_year}),
          "| scheduled after cut", len(later), collections.Counter(r["k"] for r in later))
    for y in range(year - 2, year + 1):
        ev = [r for r in rows if r["d"].year == y and (r["d"].month, r["d"].day) <= (cut.month, cut.day)]
        print(y, "same-window events", len(ev), collections.Counter(r["k"] for r in ev), "codes",
              {k: len({r["stock_code"] for r in ev if r["k"] == k}) for k in ["stock", "etf", "bond_etf"]})
    print(f"month dist {year} stock:", dict(sorted(collections.Counter(r["d"].month for r in in_year if r["k"] == "stock").items())))
    print(f"month dist {year} etf+bond:", dict(sorted(collections.Counter(r["d"].month for r in in_year if r["k"] in ("etf", "bond_etf")).items())))
    print("busiest days stock:", collections.Counter(r["d"].isoformat() for r in in_year if r["k"] == "stock").most_common(5))
    print("busiest days all:", collections.Counter(r["d"].isoformat() for r in in_year).most_common(5))
    print("stock only stock-dividend events:", sum(1 for r in in_year if r["k"] == "stock" and r["sd"] > 0),
          " cash>0:", sum(1 for r in in_year if r["k"] == "stock" and r["cash"] > 0))
    cnt = collections.Counter(r["stock_code"] for r in in_year if r["k"] == "stock" and r["cash"] > 0)
    print("stock payout count dist:", dict(sorted(collections.Counter(cnt.values()).items())))
    for y in range(year - 5, year):
        c = collections.Counter(r["stock_code"] for r in rows if r["d"].year == y and r["k"] == "stock" and r["cash"] > 0)
        print(y, "stocks paying >1x:", sum(1 for v in c.values() if v > 1), "of", len(c))

    print(f"== 2 殖利率 (股票, {year} 各次現金股利/除息前股價 加總)")

    def annual_yield(y, kinds=("stock",)):
        acc = collections.defaultdict(float)
        bad = set()
        for r in rows:
            if r["d"].year != y or r["k"] not in kinds or r["cash"] <= 0:
                continue
            if y == year and r["d"] > cut:
                continue
            if r["px"] <= 0:
                bad.add(r["stock_code"])
                continue
            acc[r["stock_code"]] += r["cash"] / r["px"] * 100
        return {c: v for c, v in acc.items() if c not in bad}, bad

    for y in range(year - 3, year + 1):
        ay, bad = annual_yield(y)
        v = list(ay.values())
        print(y, "n", len(v), "bad", len(bad), "median %.2f p25 %.2f p75 %.2f p90 %.2f" % (q(v, .5), q(v, .25), q(v, .75), q(v, .9)),
              "≥5%:", pct(sum(x >= 5 for x in v), len(v)), "≥7%:", pct(sum(x >= 7 for x in v), len(v)), "≥10%", sum(x >= 10 for x in v))
    ay_now, _ = annual_yield(year)
    buckets = collections.Counter()
    for x in ay_now.values():
        buckets["<2" if x < 2 else "2-3" if x < 3 else "3-4" if x < 4 else "4-5" if x < 5 else "5-6" if x < 6 else "6-7" if x < 7 else "7-10" if x < 10 else "≥10"] += 1
    print(year, "bucket", [(k, buckets[k]) for k in ["<2", "2-3", "3-4", "4-5", "5-6", "6-7", "7-10", "≥10"]])
    basic = {b["公司代號"]: b["產業別"] for b in load(args.data, "basic_L.json")}
    by_industry = collections.defaultdict(list)
    for c, v in ay_now.items():
        ind = basic.get(c)
        if ind:
            by_industry[ind].append(v)
    print("listed with industry:", sum(len(v) for v in by_industry.values()))
    res = [(INDUSTRY.get(k, "?" + k), len(v), q(v, .5)) for k, v in by_industry.items() if len(v) >= 15]
    for name, n, m in sorted(res, key=lambda x: -x[2]):
        print(f"  {name} n={n} median={m:.2f}")

    print("== 3 填息 (days_to_fill: 日曆天, 除息日=第1天, 盤中最高≥除息前收盤)")
    fc = f"(1/1-{fill_cut.month}/{fill_cut.day} 除息)"

    def fill_stats(y, kinds, win):
        ev = [r for r in rows if r["d"].year == y and r["k"] in kinds and r["cash"] > 0]
        ev = [r for r in ev if (r["d"].month, r["d"].day) <= (fill_cut.month, fill_cut.day)]
        n = len(ev)
        nn = sum(1 for r in ev if r.get("days_to_fill") is None)
        ok = sum(1 for r in ev if (r.get("days_to_fill") or 0) >= 1 and r["days_to_fill"] <= win)
        return ok, n, nn

    for kinds, label in [(("stock",), "股票"), (("etf",), "股票型ETF"), (("bond_etf",), "債券ETF")]:
        for y in range(year - 4, year + 1):
            for win in (7, 30, 60):
                ok, n, nn = fill_stats(y, kinds, win)
                print(label, y, fc, f"{win}天內", pct(ok, n), "null", nn)
    for kinds, label in [(("stock",), "股票"), (("etf",), "ETF")]:
        for y in (year - 1, year):
            v = [r["days_to_fill"] for r in rows if r["d"].year == y and r["d"] <= dt.date(y, fill_cut.month, fill_cut.day)
                 and r["k"] in kinds and r["cash"] > 0 and (r.get("days_to_fill") or 0) >= 1]
            print(label, y, "filled median days", q(v, .5), "n", len(v))

    def event_bucket(r):
        ey = r["cash"] / r["px"] * 100
        return "<3" if ey < 3 else "3-5" if ey < 5 else "5-7" if ey < 7 else "≥7"

    print(f"-- {year} 股票 event-yield bucket vs 60天填息 {fc}")
    bk = collections.defaultdict(lambda: [0, 0])
    for r in rows:
        if r["d"].year == year and r["d"] <= fill_cut and r["k"] == "stock" and r["cash"] > 0 and r["px"] > 0:
            key = event_bucket(r)
            bk[key][1] += 1
            if (r.get("days_to_fill") or 0) >= 1 and r["days_to_fill"] <= 60:
                bk[key][0] += 1
    for k in ["<3", "3-5", "5-7", "≥7"]:
        print(" ", k, pct(*bk[k]))
    for y in range(year - 3, year):
        bk = collections.defaultdict(lambda: [0, 0])
        for r in rows:
            if r["d"].year == y and r["k"] == "stock" and r["cash"] > 0 and r["px"] > 0:
                key = event_bucket(r)
                bk[key][1] += 1
                if (r.get("days_to_fill") or 0) >= 1:
                    bk[key][0] += 1
        print(" ", y, "一年內填息 by bucket", [(k, pct(*bk[k])) for k in ["<3", "3-5", "5-7", "≥7"]])

    print("== 4 穩定度 (股票；當年含截止日後已公告的)")
    yrs = stock_cash_by_year(rows, year)
    paid = {c for c, v in yrs.items() if v.get(year)}

    def consec(c):
        n, y = 0, year
        while yrs[c].get(y):
            n += 1
            y -= 1
        return n

    cc = collections.Counter(consec(c) for c in paid)
    print(year, "paying stocks", len(paid), "consec dist", dict(sorted(cc.items())))
    print(f"11年({year - 10}-{year})每年配", cc[11])
    span = range(year - 4, year + 1)
    every = [c for c in paid if all(yrs[c].get(y) for y in span)]
    nd = [c for c in every if all(yrs[c][y + 1] >= yrs[c][y] - 1e-9 for y in range(year - 4, year))]
    inc = [c for c in nd if yrs[c][year] > yrs[c][year - 4]]
    print(f"{year - 4}-{year} 每年配且逐年不減:", len(nd), f"(其中{year}>{year - 4}:", len(inc), f") / {year - 4}-{year}每年配:", len(every))
    both = [c for c in paid if yrs[c].get(year - 1)]
    up = sum(yrs[c][year] > yrs[c][year - 1] + 1e-9 for c in both)
    dn = sum(yrs[c][year] < yrs[c][year - 1] - 1e-9 for c in both)
    print(f"{year} vs {year - 1} (股票, 兩年都配):", len(both), "增", up, "減", dn, "持平", len(both) - up - dn)
    print(f"{year} 配但 {year - 1} 沒配:", sum(1 for c in paid if not yrs[c].get(year - 1)))
    print(f"{year - 1} 配但 {year}(含已公告)沒配:", sum(1 for c, v in yrs.items() if v.get(year - 1) and not v.get(year)))


def stock_cash_by_year(rows, year):
    yrs = collections.defaultdict(lambda: collections.defaultdict(float))
    for r in rows:
        y = int(r["ex_date"][:4])
        if kind(r["stock_code"]) == "stock" and float(r.get("cash_dividend") or 0) > 0 and year - 10 <= y <= year:
            # 跨年比較（增減、逐年不減）要同一股數基準，遇股份分割先換成現行股數
            yrs[r["stock_code"]][y] += cash_current_shares(r)
    return yrs


# ---------- etf ----------

def cmd_etf(args):
    year, cut = args.year, args.cut.isoformat()
    rows = load_rows(args.data)
    screener = {r["stock_code"]: r for r in load(args.data, "screener.json")}
    for r in rows:
        r["k"] = kind(r["stock_code"])
        r["e"] = r["ex_date"][:10]
        r["cash"] = float(r["cash_dividend"] or 0)
        r["px"] = float(r["stock_price"] or 0)
    this_year = [r for r in rows if r["e"].startswith(str(year))]
    funds = {k: {r["stock_code"] for r in this_year if r["k"] == k} for k in ("etf", "bond_etf")}
    print(f"== ETF {year} (含截止日後已公告) 配息檔數", {k: len(v) for k, v in funds.items()})
    print(f"   ≤{cut} events", collections.Counter(r["k"] for r in this_year if r["e"] <= cut))
    first = {}
    for r in sorted(rows, key=lambda r: r["e"]):
        first.setdefault(r["stock_code"], r["e"])
    for k in ("etf", "bond_etf"):
        new = [c for c, f in first.items() if f.startswith(str(year)) and kind(c) == k]
        print(k, f"first distribution in {year}:", len(new), "of which active A/D:", sum(1 for c in new if c[-1] in "AD"))
    freq = collections.Counter()
    for c in funds["etf"] | funds["bond_etf"]:
        freq[(kind(c), screener.get(c, {}).get("frequency"))] += 1
    print("frequency", sorted(freq.items(), key=lambda x: (x[0][0], -x[1])))
    months = collections.defaultdict(set)
    for r in this_year:
        if r["k"] == "etf":
            months[r["stock_code"]].add(int(r["e"][5:7]))
    cycles = collections.Counter(
        tuple(sorted({m % 3 for m in ms})) for c, ms in months.items() if screener.get(c, {}).get("frequency") == "季配")
    print("equity quarterly ETF month-mod3 cycles (1=1/4/7/10, 2=2/5/8/11, 0=3/6/9/12):", cycles)
    comp = [r for r in this_year if r["e"] <= cut and r["k"] in ("etf", "bond_etf") and r.get("income_composition")]
    print("events with composition", len(comp), "of", sum(1 for r in this_year if r["e"] <= cut and r["k"] in ("etf", "bond_etf")))
    for k in ("etf", "bond_etf"):
        levy = [float(r["income_composition"].get("capital_levy") or 0) for r in comp if r["k"] == k]
        if levy:
            print(k, "n", len(levy), "levy median", q(levy, .5), "p75", q(levy, .75), "share>0", sum(x > 0 for x in levy),
                  ">=50", sum(x >= 50 for x in levy), ">=80", sum(x >= 80 for x in levy))
    agg = collections.defaultdict(float)
    equity = [r for r in comp if r["k"] == "etf"]
    for r in equity:
        for key, v in r["income_composition"].items():
            agg[key] += float(v or 0)
    if equity:
        print("equity ETF avg composition", {k: round(v / len(equity), 1) for k, v in agg.items()})
    print("== popular")
    for row in popular_etfs(rows, screener, year, cut):
        print(row)


def popular_etfs(rows, screener, year, cut):
    out = []
    for code in POPULAR_ETFS:
        ev = sorted([r for r in rows if r["stock_code"] == code and r["ex_date"][:4] == str(year)], key=lambda r: r["ex_date"])
        done = [r for r in ev if r["ex_date"][:10] <= cut]
        announced = [r for r in ev if (r["cash_dividend"] or 0) > 0]
        if not done or not announced:
            print(code, "沒有資料，略過", file=sys.stderr)
            continue
        yield_sum = sum(r["cash_dividend"] / r["stock_price"] * 100 for r in done if r["stock_price"] and r["cash_dividend"])
        fills = [r["days_to_fill"] for r in done if r["days_to_fill"] is not None and r["days_to_fill"] >= 1]
        out.append(dict(
            code=code, name=ev[0]["stock_name"], freq=screener.get(code, {}).get("frequency"), events=len(ev),
            annCash=round(sum(cash_current_shares(r) for r in announced), 3),  # 按現行每單位
            first=announced[0]["cash_dividend"], last=announced[-1]["cash_dividend"], lastEx=announced[-1]["ex_date"][:10],
            pending=len(ev) - len(announced), yieldSum=round(yield_sum, 2),
            filled=len(fills), done=len(done), medFill=sorted(fills)[len(fills) // 2] if fills else None,
            obs=sum(1 for r in done if r["days_to_fill"] is None), px0=done[0]["stock_price"], px1=done[-1]["stock_price"],
        ))
    return out


# ---------- review-data（SCREEN_RESULTS 與 POPULAR_ETFS）----------

def screen(rows, year, cut):
    """① 近 11 年每年配現金 ② 當年殖利率 ≥ 4%（截止日前）③ 前 5 年每次配息都在一年內填息。"""
    stocks = [r for r in rows if kind(r["stock_code"]) == "stock"]
    yrs = stock_cash_by_year(stocks, year)
    names = {r["stock_code"]: r["stock_name"] for r in stocks}
    start, end = f"{year}-01-01", cut
    y_now = collections.defaultdict(float)
    bad = set()
    for r in stocks:
        if not (start <= r["ex_date"][:10] <= end) or not (r["cash_dividend"] or 0) > 0:
            continue
        if not r["stock_price"]:
            bad.add(r["stock_code"])
            continue
        y_now[r["stock_code"]] += r["cash_dividend"] / r["stock_price"] * 100
    paid = len({c for c, v in yrs.items() if v.get(year)})
    step1, step2, res = 0, 0, []
    for c in sorted(yrs):
        if not all(yrs[c].get(y) for y in range(year - 10, year + 1)):
            continue
        step1 += 1
        if c in bad or y_now.get(c, 0) < 4:
            continue
        step2 += 1
        ev = [r for r in stocks if r["stock_code"] == c and year - 5 <= int(r["ex_date"][:4]) <= year - 1 and (r["cash_dividend"] or 0) > 0]
        ok = sorted(r["days_to_fill"] for r in ev if (r["days_to_fill"] or 0) >= 1)
        if ev and len(ok) == len(ev):
            res.append({"code": c, "name": names[c], "yield": round(y_now[c], 2), "fillMedian": ok[len(ok) // 2], "events": len(ev)})
    print("screen funnel", paid, step1, step2, len(res), file=sys.stderr)
    return res


def cmd_review_data(args):
    rows = load_rows(args.data)
    screener = {r["stock_code"]: r for r in load(args.data, "screener.json")}
    cut = args.cut.isoformat()
    today = dt.date.today().isoformat()
    out = f"// 由 uGoodly 資料庫整理（資料截至 {cut}，{today} 計算）；整理方式見文章「資料說明」段落\n"
    out += "export const SCREEN_RESULTS = " + json.dumps(screen(rows, args.year, cut), ensure_ascii=False) + ";\n\n"
    out += "export const POPULAR_ETFS = " + json.dumps(popular_etfs(rows, screener, args.year, cut), ensure_ascii=False) + ";\n"
    with open(args.out, "w", encoding="utf-8", newline="\n") as f:
        f.write(out)
    print("wrote", args.out)


def main():
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="cmd", required=True)
    for name in ("fetch", "stats", "etf", "review-data"):
        p = sub.add_parser(name)
        p.add_argument("--data", required=True, help="資料目錄（放在 repo 外）")
        p.add_argument("--year", type=int, required=True)
        if name != "fetch":
            p.add_argument("--cut", type=dt.date.fromisoformat, required=True, help="除息日截止，例如 2026-11-30")
        if name == "stats":
            p.add_argument("--fill-cut", default="09-30", help="填息統計只算這天以前除息的（MM-DD），預設 09-30")
        if name == "review-data":
            p.add_argument("--out", required=True, help="輸出的 reviewData.mjs 路徑")
    args = parser.parse_args()
    {"fetch": cmd_fetch, "stats": cmd_stats, "etf": cmd_etf, "review-data": cmd_review_data}[args.cmd](args)


if __name__ == "__main__":
    main()
