import test from "node:test";
import assert from "node:assert/strict";
import { filterRestaurants, normalize, servesMeal } from "../src/lib/search.ts";
import { parseRoute, routeHash } from "../src/lib/routing.ts";
import { readDraft } from "../src/lib/drafts.ts";
const base = {
  id: "1",
  name: "銀座 久兵衛",
  nameEn: "Ginza Kyubey",
  genre: "寿司",
  area: "銀座",
  region: "関東",
  address: "東京都中央区銀座",
  nearestStation: "銀座駅",
  description: "寿司と会食",
  privateRoomType: "完全個室",
  tags: ["会食"],
  avgPricePerPerson: 38000,
  openHours: "12:00〜14:00 / 17:00〜22:00",
};
const list = [
  base,
  {
    ...base,
    id: "2",
    name: "大阪レストラン",
    nameEn: "Osaka Dining",
    region: "関西",
    area: "大阪",
    nearestStation: "大阪駅",
    address: "大阪府大阪市",
    avgPricePerPerson: 18000,
    mealPricing: { dinner: { minPerPerson: 18000, extraFees: [], extraFeesUnknown: false, drinksIncluded: null } },
    openHours: "17:00〜22:00",
  },
];
test("normalizes full-width text and case", () =>
  assert.equal(normalize(" ＧＩＮＺＡ "), "ginza"));
test("search includes address so Tokyo city shortcut works", () =>
  assert.deepEqual(
    filterRestaurants(list, { query: "東京" }).map((r) => r.id),
    ["1"],
  ));
test("multiple search words use AND and whitespace trims", () =>
  assert.equal(filterRestaurants(list, { query: " 銀座　寿司 " }).length, 1));
test("English names are case-insensitive", () =>
  assert.equal(filterRestaurants(list, { query: "GINZA" }).length, 1));
test("combines budget and saved candidates", () =>
  assert.deepEqual(
    filterRestaurants(list, { budget: "20000", saved: "1" }, ["2"]).map(
      (r) => r.id,
    ),
    ["2"],
  ));
test("saved empty state has no results", () =>
  assert.equal(filterRestaurants(list, { saved: "1" }, []).length, 0));
test("lunch and dinner use hours rather than absent keywords", () => {
  assert.equal(filterRestaurants(list, { meal: "lunch" }).length, 1);
  assert.equal(filterRestaurants(list, { meal: "dinner" }).length, 2);
});
test("all-day hours include dinner", () =>
  assert.equal(
    servesMeal({ ...base, openHours: "11:30〜22:00" }, "dinner"),
    true,
  ));
test("sort does not mutate catalog", () => {
  assert.deepEqual(
    filterRestaurants(list, { sort: "price_asc" }).map((r) => r.id),
    ["2", "1"],
  );
  assert.equal(list[0].id, "1");
});
test("reset clears keyword and filters", () =>
  assert.equal(filterRestaurants(list, {}).length, 2));
test("search route round trips Japanese and URL characters", () => {
  const params = {
    query: "銀座 & 寿司",
    budget: "40000",
    privateRoom: "完全個室",
    meal: "lunch",
    saved: "1",
  };
  assert.deepEqual(parseRoute(routeHash("search", undefined, params)), {
    page: "search",
    params,
  });
});
test("detail URL retains all return search conditions", () => {
  const params = { region: "関東", sort: "price_asc" };
  assert.deepEqual(parseRoute(routeHash("detail", "1", params)), {
    page: "detail",
    restaurantId: "1",
    params,
  });
});
test("OAuth fragment and invalid route do not break rendering", () => {
  assert.equal(parseRoute("#access_token=x").page, "home");
  assert.equal(parseRoute("#/unknown").page, "home");
});
test("draft malformed JSON falls back safely", () => {
  globalThis.localStorage = { getItem: () => "malformed" };
  assert.deepEqual(readDraft("draft", { author: "", rating: 0 }), {
    author: "",
    rating: 0,
  });
});
test("draft schema ignores incompatible types", () => {
  globalThis.localStorage = {
    getItem: () =>
      JSON.stringify({
        author: "A",
        rating: "bad",
        tags: [12],
        businessSpecs: null,
      }),
  };
  assert.deepEqual(
    readDraft("draft", {
      author: "",
      rating: 0,
      tags: [],
      businessSpecs: { quietness: 3 },
    }),
    { author: "A", rating: 0, tags: [], businessSpecs: { quietness: 3 } },
  );
});
test("draft storage unavailable is safe", () => {
  globalThis.localStorage = {
    getItem: () => {
      throw new Error("blocked");
    },
  };
  assert.deepEqual(readDraft("draft", { author: "" }), { author: "" });
});

test("Kyoto does not match the suffix of Tokyo prefecture", () => {
  assert.equal(filterRestaurants(list, { query: "京都" }).length, 0);
  assert.equal(filterRestaurants(list, { query: "東京都" }).length, 1);
});

import { purposePresets, presetCounts } from "../src/lib/presets.ts";
import { countWith, countWithout } from "../src/lib/search.ts";

test("purpose presets match on room type and tags", () => {
  const hotel = { ...base, id: "10", tags: ["ホテル"], privateRoomType: "完全個室" };
  const semi = { ...base, id: "11", tags: [], privateRoomType: "半個室", avgPricePerPerson: 9000, privateRoomCapacity: "2〜16名" };
  const executive = purposePresets.find((preset) => preset.key === "executive");
  assert.equal(executive.matches(hotel), true);
  assert.equal(executive.matches(semi), false);
  const team = purposePresets.find((preset) => preset.key === "team");
  assert.equal(team.matches(semi), true);
  // 平均単価が安くても、大人数の個室がなければ社内の懇親には入らない
  assert.equal(team.matches({ ...semi, privateRoomCapacity: "2〜6名" }), false);
  assert.equal(team.matches({ ...semi, privateRoomType: "なし" }), false);
  // 0件のプリセットは一覧に出さない
  assert.ok(presetCounts([hotel, semi]).every(({ count }) => count > 0));
});

test("preset filter and count helpers avoid zero-result dead ends", () => {
  const hotel = { ...base, id: "10", tags: ["ホテル"], privateRoomType: "完全個室" };
  const semi = { ...base, id: "11", tags: [], privateRoomType: "半個室" };
  const all = [hotel, semi];
  assert.deepEqual(
    filterRestaurants(all, { preset: "executive" }).map(({ id }) => id),
    ["10"],
  );
  assert.equal(countWith(all, {}, "privateRoom", "完全個室"), 1);
  assert.equal(countWithout(all, { preset: "executive" }, "preset"), 2);
});

import { extractParty, filterWithUnknown, judgeBudget, judgeCapacity, parseCapacityRanges } from "../src/lib/search.ts";
import { toRestaurant } from "../src/lib/restaurants.ts";

function price(minPerPerson, extraFees = [], extraFeesUnknown = false, drinksIncluded = null) {
  return { minPerPerson, extraFees, extraFeesUnknown, drinksIncluded };
}
const dinner = (value) => ({ ...base, mealPricing: { dinner: value } });
const roomFee = { label: "個室料", per: "room", amount: 3300, required: true };

test("最低額と必須料金の合計が予算ちょうど、1円超過、端数切り上げ", () => {
  const shop = dinner(price(19500, [roomFee]));
  assert.equal(judgeBudget(shop, 20325, undefined, 4).verdict, "within");
  for (const budget of [20324, 20000]) {
    const result = judgeBudget(shop, budget, "dinner", 4);
    assert.equal(result.totalPerPerson, 20325);
    assert.equal(result.verdict, "over");
  }
  assert.equal(judgeBudget(shop, 20000, undefined, 8).totalPerPerson, 19913);
  for (const n of [undefined, 0, -1]) {
    const result = judgeBudget(shop, 20000, undefined, n);
    assert.equal(result.verdict, "unknown");
    assert.match(result.notes.join(), /個室料1室3,300円、人数/);
  }
});

test("追加料金なし、任意料金、1人ごとの必須料金、飲み物の扱い", () => {
  assert.equal(judgeBudget(dinner(price(100)), 100).totalPerPerson, 100);
  assert.equal(judgeBudget(dinner(price(100)), 100).verdict, "within");
  assert.equal(judgeBudget(dinner(price(101)), 100).verdict, "over");
  const fees = [{ ...roomFee, required: false }, { ...roomFee, label: "席料", per: "person" }];
  for (const [included, note] of [[true, "飲み物代込み"], [false, "飲み物代別"], [null, "飲み物代は含めていません（要確認）"]]) {
    const result = judgeBudget(dinner(price(100, fees, false, included)), 3400);
    assert.equal(result.totalPerPerson, 3400);
    assert.ok(result.notes.includes(note));
    assert.match(result.notes.join(), /任意/);
  }
});

test("平均単価や価格帯から最低額を補わず、昼夜別に判定", () => {
  for (const shop of [base, dinner(null), ...[0, -1, null].map(n => dinner(price(n)))]) {
    assert.equal(judgeBudget({ ...shop, priceRange: "1万円" }, 40000).verdict, "unknown");
  }
  const shop = { ...base, mealPricing: { lunch: price(500), dinner: price(900, [], true) } };
  assert.equal(judgeBudget(shop, 1000, "lunch").verdict, "within");
  assert.equal(judgeBudget(shop, 899).verdict, "over");
  assert.equal(judgeBudget(shop, 1000).verdict, "unknown");
  assert.match(judgeBudget(shop, 1000).notes.join(), /夜.*要確認/);
});

test("定員の両端、範囲外、空白、未確認、構造化データ優先", () => {
  const shop = { ...base, privateRoomCapacity: "2〜6名、4〜10名、12〜30名" };
  // 集約表記だけでは範囲内でも断定せず要確認
  for (const n of [2, 6, 10, 11, 12, 30]) assert.equal(judgeCapacity(shop, n).verdict, "unknown");
  for (const n of [1, 31]) assert.equal(judgeCapacity(shop, n).verdict, "no");
  assert.equal(judgeCapacity(base, 4).verdict, "unknown");
  const structured = { ...shop, privateRooms: [{ min: 2, max: 6 }, { min: 4, max: 10 }, { min: 12, max: 30 }] };
  for (const n of [2, 6, 10, 12, 30]) assert.equal(judgeCapacity(structured, n).verdict, "ok");
  assert.equal(judgeCapacity(structured, 11).verdict, "unknown");
  // 構造化データが一部の個室だけの店は、集約表記の内側では除外せず要確認
  assert.equal(judgeCapacity({ ...shop, privateRooms: [{ min: 4, max: 5 }] }, 6).verdict, "unknown");
  assert.equal(judgeCapacity({ ...shop, privateRooms: [{ min: 4, max: 5 }] }, 31).verdict, "no");
  assert.deepEqual(parseCapacityRanges("２～８名 × ４室"), [{ min: 2, max: 8 }]);
  assert.deepEqual(parseCapacityRanges("4名、最大10名、10名まで、6名〜"), [
    { min: 4, max: 4 }, { min: 1, max: 10 }, { min: 1, max: 10 }, { min: 6, max: Infinity },
  ]);
});

test("人数抽出、明示人数優先、AND検索、入力順と個別解除", () => {
  const shop = { ...base, area: "名駅", privateRooms: [{ min: 4, max: 4 }] };
  const shops = [shop, { ...shop, area: "栄" }, { ...shop, privateRoomType: "なし" }, { ...shop, privateRooms: [{ min: 6, max: 6 }] }];
  for (const n of ["4名", "4人", "４名"]) {
    const query = "名駅 個室 " + n;
    assert.deepEqual(extractParty(query), { party: 4, query: "名駅 個室" });
    assert.deepEqual(filterRestaurants(shops, { query }), [shop]);
    assert.deepEqual(filterRestaurants(shops, { party: "6", query }), [shops[3]]);
  }
  const params = { query: "個室", area: "名駅", party: "4" };
  assert.deepEqual(filterRestaurants(shops, params), filterRestaurants(shops, { party: "4", area: "名駅", query: "個室" }));
  assert.equal(countWithout(shops, params, "party"), 2);
  assert.equal(countWith(shops, params, "party", "4"), 1);
});

test("和食同義語はジャンルとタグに適用し、数字入り店名も検索できる", () => {
  const shops = [{ ...base, genre: "日本料理" }, { ...base, name: "和食処３丁目" }, { ...base, tags: ["京懐石"] }];
  assert.deepEqual(filterRestaurants(shops, { query: "和食" }), shops);
  assert.deepEqual(filterRestaurants(shops, { genre: "和食" }), [shops[0], shops[2]]);
  assert.deepEqual(filterRestaurants(shops, { query: "和食処3丁目" }), [shops[1]]);
});

test("要確認の理由を併記し、予算超過・定員外・他条件不一致は除外", () => {
  const shop = { ...base };
  const ok = { ...dinner(price(100)), privateRooms: [{ min: 4, max: 4 }] };
  const shops = [shop, ok, { ...shop, privateRooms: [{ min: 6, max: 6 }] }, { ...shop, mealPricing: { dinner: price(101) } }];
  const params = { party: "4", budget: "100" };
  assert.deepEqual(filterWithUnknown(shops, params), {
    confirmed: [ok], unknown: [{ restaurant: shop, reasons: ["4名で使える個室か要確認", "夜の料金が要確認"] }],
  });
  assert.equal(countWith(shops, params, "budget", "100"), 1);
  assert.deepEqual(parseRoute(routeHash("compare", undefined, { ...params, from: "compare", compare: "1,2" })).params,
    { ...params, compare: "1,2", from: "compare" });
});

test("料金順は最低額＋必須料金で並べ、確定しない店は昇降順とも末尾", () => {
  const cheap = { ...base, id: "cheap", avgPricePerPerson: 99999, mealPricing: { dinner: price(8000, [{ label: "席料", per: "person", amount: 500, required: true }]) } };
  const pricey = { ...base, id: "pricey", avgPricePerPerson: 1000, mealPricing: { dinner: price(12000) } };
  const unknownFee = { ...base, id: "unknown", mealPricing: { dinner: price(5000, [], true) } };
  const noData = { ...base, id: "nodata", avgPricePerPerson: 1000 };
  const shops = [pricey, unknownFee, cheap, noData];
  assert.deepEqual(filterRestaurants(shops, { sort: "price_asc" }).map((r) => r.id),
    ["cheap", "pricey", "unknown", "nodata"]);
  assert.deepEqual(filterRestaurants(shops, { sort: "price_desc" }).map((r) => r.id),
    ["pricey", "cheap", "unknown", "nodata"]);
  assert.equal(filterRestaurants([{ ...base, privateRoomCapacity: "４名、２〜６名" }], { preset: "quiet" }).length, 1);
});

test("価格表示は判定と同じ基準で、平均単価を使わない", async () => {
  const { priceLabel, priceDetailLines, roomCapacityLabel } = await import("../src/lib/display.ts");
  const shop = { ...base, avgPricePerPerson: 1000, priceRange: "¥1,000〜",
    mealPricing: { lunch: price(6000), dinner: price(10000, [roomFee], false, true), source: "公式サイト", checkedOn: "2026-12-17" } };
  assert.equal(priceLabel(shop), "昼 1人 ¥6,000〜 ／ 夜 1人 ¥10,000〜＋追加料金要確認");
  assert.match(priceDetailLines(shop).join("\n"), /夜：1人 ¥10,000〜（個室料 1室 ¥3,300、飲み物代込み）/);
  assert.match(priceDetailLines(shop).join("\n"), /料金の出典：公式サイト／確認日：2026-12-17/);
  assert.equal(priceLabel({ ...base, avgPricePerPerson: 1000, priceRange: "¥8,000〜¥15,000" }),
    "価格帯 ¥8,000〜¥15,000（昼夜の区別なし・要確認）");
  assert.equal(priceLabel({ ...base, avgPricePerPerson: 1000, priceRange: "" }), "料金は要確認");
  assert.equal(roomCapacityLabel({ ...base, privateRooms: [{ label: "洋個室", min: 2, max: 6 }, { min: 12, max: 30 }] }),
    "洋個室 2〜6名、12〜30名");
});

test("不正な追加料金は時間帯単位で無効にし、列の型不一致を安全に扱う", () => {
  const shop = toRestaurant({
    meal_pricing: { lunch: price(100), dinner: price(100, [{ ...roomFee, amount: "3300" }]) },
    private_rooms: [{ min: 6, max: 2 }],
  });
  assert.deepEqual(shop.mealPricing, { lunch: price(100), dinner: null, source: undefined, checkedOn: undefined });
  assert.equal(shop.privateRooms, null);
});
