import type { Restaurant } from "../types/index.ts";

// カード等で使う運営の一言。専用欄があればそれを、なければ初期情報の冒頭文を使う。
export function operatorOneLiner(restaurant: Restaurant): string {
  if (restaurant.operatorComment?.trim()) return restaurant.operatorComment.trim();
  const summary = restaurant.initialInfo?.summary ?? "";
  const first = summary.split("。")[0]?.trim();
  return first ? `${first}。` : "";
}
