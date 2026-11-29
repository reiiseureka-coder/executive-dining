import assert from 'node:assert/strict';
import test from 'node:test';
import { createClient } from '@supabase/supabase-js';
import {
  changeRestaurantStatus, filterRestaurants, initialInfoVisibility, loadAdminRestaurants,
  saveAdminRestaurant, saveInitialInfo,
} from '../src/lib/adminRestaurants.ts';

function memoryStorage() {
  const items = new Map();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  };
}

test('local list supports intersecting filters and persists confirmed status changes', async () => {
  const storage = memoryStorage();
  const rows = await loadAdminRestaurants(null, storage);
  assert.equal(rows.length, 6);
  const [first] = rows;
  const { name, area } = first.restaurant;
  assert.deepEqual(filterRestaurants(rows, ` ${name} `, 'published', area), [first]);
  assert.deepEqual(filterRestaurants(rows, name, 'published', '対象外'), []);
  assert.strictEqual(await changeRestaurantStatus(rows, first, () => false, null, storage), rows);

  const next = await changeRestaurantStatus(rows, first, () => true, null, storage);
  assert.equal(filterRestaurants(next, name, 'published', area).length, 0);
  assert.equal(filterRestaurants(next, name, 'draft', area).length, 1);
  assert.ok(next[0].updatedAt);
  assert.deepEqual(await loadAdminRestaurants(null, storage), next);
});

test('local editing preserves initial information and applies the three-review visibility rule', async () => {
  const storage = memoryStorage();
  const rows = await loadAdminRestaurants(null, storage);
  const row = rows.find((item) => item.publishedReviewCount < 3);
  const form = { ...row.restaurant, receiptAvailable: true, description: '編集内容' };
  const { rows: savedRows, saved } = await saveAdminRestaurant(rows, row, form, 'published', null, storage);
  assert.equal(saved.restaurant.description, '編集内容');
  assert.equal(saved.receiptAvailable, true);
  assert.equal(initialInfoVisibility(saved), '未登録');

  const info = { summary: '要約', source_service: '出典', source_checked_on: '2026-11-29' };
  const withInfo = await saveInitialInfo(savedRows, saved, info, undefined, null, storage);
  const edited = withInfo.find((item) => item.restaurant.id === row.restaurant.id);
  assert.equal(initialInfoVisibility(edited), '表示中');
  assert.equal(initialInfoVisibility({ ...edited, publishedReviewCount: 3 }), '非表示');
  assert.equal(initialInfoVisibility({ ...edited, status: 'draft' }), '非表示');
  const updated = await saveInitialInfo(withInfo, edited, { ...info, summary: '追記' }, edited.initialInfo[0].id, null, storage);
  const reloaded = (await loadAdminRestaurants(null, storage)).find((item) => item.restaurant.id === row.restaurant.id);
  assert.equal(reloaded.initialInfo.length, 1);
  assert.equal(reloaded.initialInfo[0].summary, '追記');
  assert.equal(reloaded.restaurant.description, '編集内容');
  assert.equal(updated.length, rows.length);
});

test('configured database counts published reviews for drafts and sends a status-only update', async () => {
  const data = {
    id: 'db-1', name: 'DB店舗', genre: '寿司', region: '関東', area: '銀座', address: '住所',
    nearest_station: '銀座駅', price_range: '価格帯', private_room_type: '完全個室',
    status: 'draft', updated_at: null, review_count: 40, receipt_available: true,
  };
  const writes = [];
  const client = createClient('http://localhost:54321', 'test-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input, init) => {
      const request = new Request(input, init);
      const url = new URL(request.url);
      if (request.method === 'PATCH') {
        writes.push({ filters: url.searchParams, body: await request.json() });
        return Response.json({ ...data, status: 'published', updated_at: '2026-11-29T08:00:00Z' });
      }
      if (Number(url.searchParams.get('offset')) > 0) return Response.json([]);
      if (url.pathname.endsWith('/restaurants')) {
        assert.equal(url.searchParams.get('status'), null);
        return Response.json([data]);
      }
      if (url.pathname.endsWith('/reviews')) {
        assert.equal(url.searchParams.get('status'), 'eq.published');
        return Response.json([{ restaurant_id: data.id }]);
      }
      return Response.json([]);
    } },
  });
  const storage = { setItem: () => assert.fail('DB writes must not use local storage') };
  const rows = await loadAdminRestaurants(client, storage);
  assert.equal(rows[0].publishedReviewCount, 1);
  const next = await changeRestaurantStatus(rows, rows[0], () => true, client, storage);
  assert.equal(next[0].status, 'published');
  assert.equal(next[0].publishedReviewCount, 1);
  assert.deepEqual(writes[0].body, { status: 'published' });
  assert.equal(writes[0].filters.get('id'), 'eq.db-1');
  assert.equal(writes[0].filters.get('status'), 'eq.draft');
  assert.equal(writes[0].filters.get('updated_at'), 'is.null');
});
