import test from "node:test";
import assert from "node:assert/strict";
import { buildShareText } from "../src/lib/share.ts";

test("共有文は第一候補を選択時のみ示し、要確認点を含め、メモを除く", () => {
  const selected = [{ id: "1", name: "テスト店", privateRoomType: "完全個室", privateRoomCapacity: "", memo: "個人用の秘密" }];
  const url = "https://example.test/#/compare?compare=1";
  for (const first of [undefined, "1"]) {
    const text = buildShareText(selected, url, first);
    assert.equal(text.includes("第一候補"), Boolean(first));
    assert.ok(text.includes(url));
    assert.match(text, /要確認/);
    assert.doesNotMatch(text, /個人用の秘密/);
  }
});

test("共有文は確認済みの時間帯別最低額と個室定員を使い、平均単価を転用しない", () => {
  const restaurant = {
    id: "a", name: "テスト店", privateRoomType: "完全個室",
    privateRooms: [{ min: 2, max: 6 }], avgPricePerPerson: 9999,
    mealPricing: {
      dinner: { minPerPerson: 19500, extraFeesUnknown: true, extraFees: [], drinksIncluded: null },
    },
  };
  const text = buildShareText([restaurant], "#/compare?compare=a");
  assert.match(text, /2〜6名/);
  assert.match(text, /夜の食事代 1人¥19,500〜/);
  assert.match(text, /夜の追加料金要確認/);
  assert.match(text, /昼の料金要確認/);
  assert.doesNotMatch(text, /9,999|9999/);
});
