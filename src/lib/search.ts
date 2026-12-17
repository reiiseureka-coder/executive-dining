import type { Restaurant } from "../types/index.ts";
import { findPreset } from "./presets.ts";

export interface SearchParams {
  query?: string;
  region?: string;
  area?: string;
  genre?: string;
  privateRoom?: string;
  meal?: string;
  budget?: string;
  sort?: string;
  saved?: string;
  preset?: string;
  compare?: string;
}
export const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .replaceAll("東京都", "東京 ")
    .replaceAll("京都府", "京都 ")
    .toLocaleLowerCase("ja")
    .trim();

// Meal filters use listed opening hours, not an unrelated keyword match.
export function servesMeal(restaurant: Restaurant, meal?: string): boolean {
  if (!meal) return true;
  const starts = Array.from(
    restaurant.openHours.matchAll(/(\d{1,2}):\d{2}\s*[〜～–-]/g),
    (match) => Number(match[1]),
  );
  return meal === "lunch"
    ? starts.some((hour) => hour < 15)
    : starts.some((hour) => hour >= 15) ||
        /[〜～–-]\s*(?:1[7-9]|2[0-3]):/.test(restaurant.openHours);
}

export function filterRestaurants(
  restaurants: Restaurant[],
  params: SearchParams,
  savedIds: string[] = [],
): Restaurant[] {
  const terms = normalize(params.query ?? "")
    .split(/\s+/)
    .filter(Boolean);
  const preset = findPreset(params.preset);
  const filtered = restaurants.filter((restaurant) => {
    const text = normalize(
      [
        restaurant.name,
        restaurant.nameEn,
        restaurant.genre,
        restaurant.area,
        restaurant.address,
        restaurant.nearestStation,
        restaurant.description,
        restaurant.privateRoomType,
        ...restaurant.tags,
      ].join(" "),
    );
    return (
      terms.every((term) => text.includes(term)) &&
      (!params.region || restaurant.region === params.region) &&
      (!params.area || restaurant.area === params.area) &&
      (!params.genre || restaurant.genre === params.genre) &&
      (!params.privateRoom ||
        restaurant.privateRoomType === params.privateRoom) &&
      (!params.budget ||
        (restaurant.avgPricePerPerson !== null &&
          restaurant.avgPricePerPerson <= Number(params.budget))) &&
      servesMeal(restaurant, params.meal) &&
      (!preset || preset.matches(restaurant)) &&
      (params.saved !== "1" || savedIds.includes(restaurant.id))
    );
  });
  const roomRank = (restaurant: Restaurant) =>
    restaurant.privateRoomType === "完全個室"
      ? 0
      : restaurant.privateRoomType === "部屋個室"
        ? 1
        : restaurant.privateRoomType === "半個室"
          ? 2
          : 3;
  return filtered.sort((a, b) => {
    // おすすめ順: 個室の仕切り（完全個室→部屋個室→半個室→なし）と
    // 運営確認日の新しさで並べる。広告費による順位変更はない（P8で画面にも明示）。
    if (params.sort === "recommended") {
      const byRoom = roomRank(a) - roomRank(b);
      if (byRoom) return byRoom;
      return (b.initialInfo?.sourceCheckedOn ?? "").localeCompare(
        a.initialInfo?.sourceCheckedOn ?? "",
      );
    }
    if (params.sort === "rating")
      return (
        (b.memberRating ?? -1) - (a.memberRating ?? -1) ||
        (b.memberReviewCount ?? 0) - (a.memberReviewCount ?? 0)
      );
    if (params.sort === "reviews")
      return (b.memberReviewCount ?? 0) - (a.memberReviewCount ?? 0);
    if (params.sort === "price_asc")
      return (a.avgPricePerPerson ?? Infinity) - (b.avgPricePerPerson ?? Infinity);
    if (params.sort === "price_desc")
      return (b.avgPricePerPerson ?? -Infinity) - (a.avgPricePerPerson ?? -Infinity);
    if (params.sort === "name") return a.name.localeCompare(b.name, "ja");
    return 0;
  });
}

// 条件を1つ外した場合の件数（0件回避の提案用、P2）
export function countWithout(
  restaurants: Restaurant[],
  params: SearchParams,
  key: keyof SearchParams,
  savedIds: string[] = [],
): number {
  return filterRestaurants(restaurants, { ...params, [key]: "" }, savedIds)
    .length;
}

// 候補値を選んだ場合の件数プレビュー（P2）
export function countWith(
  restaurants: Restaurant[],
  params: SearchParams,
  key: keyof SearchParams,
  value: string,
  savedIds: string[] = [],
): number {
  return filterRestaurants(restaurants, { ...params, [key]: value }, savedIds)
    .length;
}
