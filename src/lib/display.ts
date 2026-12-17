import type { Restaurant } from "../types/index.ts";

export function operatorOneLiner(restaurant: Restaurant): string {
  return restaurant.operatorComment?.trim() ?? "";
}

export const periods = ["lunch", "dinner"] as const;
type Period = typeof periods[number];
export const periodLabel = (meal: Period) => meal === "lunch" ? "昼" : "夜";
export const yen = (amount: number) => `¥${amount.toLocaleString("ja-JP")}`;

export function capacityText(r: Restaurant) {
  return r.privateRooms?.length
    ? r.privateRooms.map(({ label, min, max, seatType }) =>
        [label, min === max ? `${min}名` : `${min}〜${max}名`, seatType].filter(Boolean).join(" ")
      ).join("、")
    : r.privateRoomCapacity;
}

export function roomText(r: Restaurant) {
  return [r.privateRoomType, capacityText(r) || "定員要確認",
    r.seatTypes?.join("・") || (r.tags?.includes("椅子席") && "椅子席")]
    .filter(Boolean).join("／");
}

export function estimate(r: Restaurant) {
  return r.avgPricePerPerson && r.avgPricePerPerson > 0
    ? `1人予算の目安 ${yen(r.avgPricePerPerson)}（平均単価）`
    : r.priceRange ? `価格帯 ${r.priceRange}` : "";
}

export function mealText(r: Restaurant, meal: Period) {
  const price = r.mealPricing?.[meal];
  const min = price?.minPerPerson;
  const fallback = estimate(r);
  const base = min && min > 0 ? `1人 ${yen(min)}〜` : `要確認${fallback ? "／" + fallback : ""}`;
  if (!price) return base;
  return base + "／" + (price.drinksIncluded == null ? "飲み物代は含めていません（要確認）"
    : price.drinksIncluded ? "飲み物代込み" : "飲み物代別");
}

export function feeText(r: Restaurant, meal: Period) {
  const price = r.mealPricing?.[meal];
  if (!price) return "要確認";
  const fees = price.extraFees.map(fee =>
    `${fee.label} ${fee.per === "room" ? "1室" : "1人"}${yen(fee.amount)}（${fee.required ? "必須" : "任意"}）`);
  if (price.extraFeesUnknown) fees.push("必須追加料金の金額要確認");
  return fees.join("、") || "なし";
}

export function officialLink(r: Restaurant) {
  const url = r.officialUrl?.trim();
  return url && /^https?:\/\//i.test(url)
    ? { href: url, label: "公式サイト" }
    : { href: `https://www.google.com/search?q=${encodeURIComponent(`${r.name} ${r.area} 公式サイト`)}`, label: "Googleで公式サイトを探す" };
}
