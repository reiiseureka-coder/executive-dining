import test from "node:test";
import assert from "node:assert/strict";
import { reviewMatchesTopic, topicCounts } from "../src/lib/reviews.ts";

const review = (comment, privateRoomDetail = "") => ({
  id: comment,
  comment,
  privateRoomDetail,
});

test("topic chips count mentions and filter reviews", () => {
  const reviews = [
    review("完全個室で静かに話せました。接客も丁寧でした。"),
    review("会計は請求書払いに対応してもらえました。"),
    review("料理の提供テンポが良かった。"),
  ];
  const counts = Object.fromEntries(
    topicCounts(reviews).map(({ key, count }) => [key, count]),
  );
  assert.equal(counts.room, 1);
  assert.equal(counts.quiet, 1);
  assert.equal(counts.payment, 1);
  assert.equal(reviewMatchesTopic(reviews[1], "payment"), true);
  assert.equal(reviewMatchesTopic(reviews[1], "room"), false);
  assert.equal(reviewMatchesTopic(reviews[0], ""), true);
});
