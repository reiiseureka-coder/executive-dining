import { capacityRanges } from "./capacity.ts";
export { parseCapacityRanges } from "./capacity.ts";
import type { Restaurant } from "../types/index.ts";
import { findPreset } from "./presets.ts";

export interface SearchParams {
  party?: string;
  seat?: string;
  stationDirect?: string;
  first?: string;
  from?: string;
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

export function extractParty(query: string) {
  const normalized = query.normalize("NFKC");
  const match = normalized.match(/(\d{1,3})\s*(?:名|人)/);
  return {
    party: match ? Number(match[1]) : undefined,
    query: (match ? normalized.replace(match[0], " ") : normalized).trim().replace(/\s+/g, " "),
  };
}

export function judgeCapacity(restaurant: Restaurant, party: number): {
  verdict: "ok" | "no" | "unknown";
  ranges: ReturnType<typeof capacityRanges>;
} {
  const ranges = capacityRanges(restaurant);
  if (ranges.some(({ min, max }) => min <= party && party <= max))
    return { verdict: "ok", ranges };
  const outside = ranges.length > 0 &&
    (ranges.every(({ min }) => party < min) || ranges.every(({ max }) => party > max));
  return { verdict: outside ? "no" : "unknown", ranges };
}

export function judgeBudget(restaurant: Restaurant, budget: number, meal?: string, party?: number) {
  const period = meal === "lunch" ? "lunch" : "dinner";
  const label = period === "lunch" ? "昼" : "夜";
  const price = restaurant.mealPricing?.[period];
  const notes: string[] = [];
  const result = (verdict: "within" | "over" | "unknown", totalPerPerson: number | null = null) =>
    ({ verdict, totalPerPerson, meal: period, notes } as const);
  if (!price) {
    notes.push(`${label}の料金が要確認`);
    return result("unknown");
  }
  notes.push(price.drinksIncluded === null ? "飲み物代は含めていません（要確認）"
    : price.drinksIncluded ? "飲み物代込み" : "飲み物代別");
  let incomplete = price.extraFeesUnknown;
  if (incomplete) notes.push(`${label}は必須追加料金の金額要確認`);
  let total = price.minPerPerson ?? 0;
  for (const fee of price.extraFees) {
    const amount = `${fee.label}${fee.per === "room" ? "1室" : "1人"}${fee.amount.toLocaleString("ja-JP")}円`;
    if (!fee.required) notes.push(`${amount}（任意）`);
    else if (fee.per === "person") total += fee.amount;
    else if (party && party > 0) total += Math.ceil(fee.amount / party);
    else {
      incomplete = true;
      notes.push(`${amount}、人数で割るため要確認`);
    }
  }
  if (!price.minPerPerson || price.minPerPerson <= 0) {
    notes.push(`${label}の最低額が要確認`);
    return result("unknown");
  }
  if (incomplete) return result(price.minPerPerson > budget ? "over" : "unknown");
  return result(total <= budget ? "within" : "over", total);
}

const japanese = ["和食", "日本料理", "懐石", "会席", "割烹", "京懐石"];

export function filterRestaurants(
  restaurants: Restaurant[], params: SearchParams, savedIds: string[] = [],
): Restaurant[] {
  return filterWithUnknown(restaurants, params, savedIds).confirmed;
}

export function filterWithUnknown(
  restaurants: Restaurant[],
  params: SearchParams,
  savedIds: string[] = [],
) {
  const extracted = extractParty(params.query ?? "");
  const party = params.party ? Number(params.party) : extracted.party;
  const terms = normalize(extracted.query)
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
    const matchesGenre = (term: string) => japanese.includes(term) &&
      japanese.some(word => restaurant.genre.includes(word) || restaurant.tags.some(tag => tag.includes(word)));
    return (
      terms.every((term) => text.includes(term) || matchesGenre(term)) &&
      (!params.region || restaurant.region === params.region) &&
      (!params.area || restaurant.area === params.area) &&
      (!params.genre || restaurant.genre === params.genre || matchesGenre(params.genre)) &&
      (!params.privateRoom ||
        restaurant.privateRoomType === params.privateRoom) &&
      (!params.seat || restaurant.seatTypes?.includes(params.seat) || restaurant.tags.includes(params.seat)) &&
      (params.stationDirect !== "1" || restaurant.stationDirect === true || restaurant.tags.includes("駅直結")) &&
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
  filtered.sort((a, b) => {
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
    if (params.sort === "price_asc" || params.sort === "price_desc") {
      const left = a.avgPricePerPerson ?? 0;
      const right = b.avgPricePerPerson ?? 0;
      if (left <= 0 || right <= 0) return Number(left <= 0) - Number(right <= 0);
      return params.sort === "price_asc" ? left - right : right - left;
    }
    if (params.sort === "name") return a.name.localeCompare(b.name, "ja");
    return 0;
  });
  const confirmed: Restaurant[] = [];
  const unknown: { restaurant: Restaurant; reasons: string[] }[] = [];
  for (const restaurant of filtered) {
    const reasons: string[] = [];
    if (party) {
      const { verdict } = judgeCapacity(restaurant, party);
      if (verdict === "no") continue;
      if (verdict === "unknown") reasons.push(`${party}名で使える個室か要確認`);
    }
    if (params.budget) {
      const { verdict, meal } = judgeBudget(restaurant, Number(params.budget), params.meal, party);
      if (verdict === "over") continue;
      if (verdict === "unknown") reasons.push(`${meal === "lunch" ? "昼" : "夜"}の料金が要確認`);
    }
    if (reasons.length) unknown.push({ restaurant, reasons });
    else confirmed.push(restaurant);
  }
  return { confirmed, unknown };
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
