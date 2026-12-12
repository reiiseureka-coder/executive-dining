import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { getRestaurants } from "../src/lib/restaurants.ts";

function mockClient(fetch) {
  return createClient("http://localhost:54321", "test-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch },
  });
}

test("unconfigured Supabase uses the six sample restaurants", async () => {
  const listing = await getRestaurants(null);
  assert.equal(listing.source, "sample");
  assert.equal(listing.restaurants.length, 6);
});

test("the query requests published rows and maps current and legacy fields", async () => {
  const common = { avg_rating: 4.25, review_count: 7, reservation_required: true };
  const rows = [
    { ...common, id: "1", status: "published", reservation_status: "不可能",
      business_specs: { service_quality: 5, serviceQuality: 3, access_ease: 4 } },
    { ...common, id: "2", status: "published", reservation_status: null,
      business_specs: { serviceQuality: 3, accessEase: 2 } },
    { ...common, id: "3", status: "published", reservation_status: null,
      reservation_required: false },
    { ...common, id: "4", status: "draft" },
  ];
  const requests = [];
  const listing = await getRestaurants(mockClient(async (request) => {
    const url = new URL(request);
    // 初期情報・口コミ集計の追加取得は空で応答する
    if (!url.pathname.endsWith("/restaurants")) return Response.json([]);
    const filter = url.searchParams.get("status");
    requests.push(filter);
    const visible = rows.filter((row) => `eq.${row.status}` === filter);
    return Response.json(visible, { headers: { "content-range": "0-2/3" } });
  }));
  assert.deepEqual(requests, ["eq.published"]);
  assert.equal(listing.source, "database");
  assert.deepEqual(listing.restaurants.map(({ id }) => id), ["1", "2", "3"]);
  const [current, legacy, unknown] = listing.restaurants;
  assert.equal(current.reservationStatus, "不可能");
  assert.equal(current.avgRating, 4.25);
  assert.equal(current.reviewCount, 7);
  assert.equal(current.businessSpecs.serviceQuality, 5);
  assert.equal(current.businessSpecs.accessEase, 4);
  assert.equal(current.businessSpecs.quietness, null);
  assert.equal(legacy.reservationStatus, "要予約");
  assert.equal(legacy.businessSpecs.serviceQuality, 3);
  assert.equal(legacy.businessSpecs.accessEase, 2);
  assert.equal(unknown.reservationStatus, null);
});

test("an empty database result stays empty while an API error uses samples", async () => {
  const empty = await getRestaurants(mockClient(async () => Response.json([])));
  assert.deepEqual(empty, { source: "database", restaurants: [] });

  const failed = await getRestaurants(mockClient(async () =>
    Response.json({ message: "permission denied" }, { status: 403 })));
  assert.equal(failed.source, "sample");
  assert.equal(failed.restaurants.length, 6);
});
