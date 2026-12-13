import test from "node:test";
import assert from "node:assert/strict";
import { getMemberReviews, reviewMatchesTopic, topicCounts } from "../src/lib/reviews.ts";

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

test("published reviews preserve available fields on older schemas", async () => {
  const row = {
    id: "review-1",
    author_initials: "T.H.",
    rating: 4,
    comment: "静かな個室でした。",
  };

  for (const version of [9, 8, 7]) {
    const queries = [];
    const query = {
      from: (table) => {
        assert.equal(table, "published_reviews");
        return query;
      },
      select: (columns) => { queries.push(columns); return query; },
      eq: () => query,
      order: () => query,
      limit: () => query,
      overrideTypes: async () => {
        const columns = queries.at(-1);
        if ((version < 9 && columns.includes("author_is_founding_member")) ||
            (version < 8 && columns.includes("party_size"))) {
          return { data: null, error: { code: "42703" } };
        }
        return {
          data: [{
            ...row,
            ...(version >= 8 ? { occasion: "初回の商談", party_size: 4 } : {}),
            ...(version >= 9 ? { author_is_founding_member: true } : {}),
          }],
          error: null,
        };
      },
    };

    const [result] = await getMemberReviews("restaurant-1", query);
    assert.equal(result.authorInitials, "T.H.");
    assert.equal(result.authorIsFoundingMember, version === 9);
    assert.equal(result.occasion, version >= 8 ? "初回の商談" : "");
    assert.equal(result.partySize, version >= 8 ? 4 : null);
    assert.equal(queries.length, 10 - version);
  }
});
