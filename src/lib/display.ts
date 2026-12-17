import type { Restaurant } from "../types/index.ts";
import { budgetBasis } from "./search.ts";

// カード等で使う運営の一言。専用欄があればそれを、なければ初期情報の冒頭文を使う。
export function operatorOneLiner(restaurant: Restaurant): string {
  if (restaurant.operatorComment?.trim()) return restaurant.operatorComment.trim();
  const summary = restaurant.initialInfo?.summary ?? "";
  const first = summary.split("。")[0]?.trim();
  return first ? `${first}。` : "";
}

const yen = (value: number) => `¥${value.toLocaleString("ja-JP")}`;

// 一覧・詳細・比較で共通の価格表示。基準は予算検索と同じ
// 「昼夜ごとの最低額＋必須追加料金」。構造化データがない店は、
// 価格帯をそのまま出さず、昼夜の区別がない旨を添えて要確認とする。
// 平均単価は表示にも使わない。
export function priceLabel(restaurant: Restaurant): string {
  const parts: string[] = [];
  for (const meal of ["lunch", "dinner"] as const) {
    const basis = budgetBasis(restaurant, meal);
    const label = meal === "lunch" ? "昼" : "夜";
    if (basis.totalPerPerson !== null) {
      parts.push(`${label} 1人 ${yen(basis.totalPerPerson)}〜`);
    } else if (basis.minPerPerson !== null) {
      parts.push(`${label} 1人 ${yen(basis.minPerPerson)}〜＋追加料金要確認`);
    }
  }
  if (parts.length) return parts.join(" ／ ");
  if (restaurant.priceRange)
    return `価格帯 ${restaurant.priceRange}（昼夜の区別なし・要確認）`;
  return "料金は要確認";
}

// 詳細で判定根拠を示すための内訳。最低額と必須追加料金を分けて出す。
export function priceDetailLines(restaurant: Restaurant): string[] {
  const lines: string[] = [];
  for (const meal of ["lunch", "dinner"] as const) {
    const label = meal === "lunch" ? "昼" : "夜";
    const price = restaurant.mealPricing?.[meal];
    if (!price) continue;
    const basis = budgetBasis(restaurant, meal);
    const fees = price.extraFees
      .map((fee) =>
        `${fee.label} ${fee.per === "room" ? "1室" : "1人"} ${yen(fee.amount)}${fee.required ? "" : "（任意）"}`)
      .join("、");
    const head = basis.minPerPerson !== null
      ? `${label}：1人 ${yen(basis.minPerPerson)}〜`
      : `${label}：最低額は要確認`;
    const tail = [
      fees,
      price.extraFeesUnknown ? "必須追加料金の金額は要確認" : "",
      !price.extraFees.length && !price.extraFeesUnknown && basis.minPerPerson !== null
        ? "追加料金なし"
        : "",
      price.drinksIncluded === true
        ? "飲み物代込み"
        : price.drinksIncluded === false
          ? "飲み物代別"
          : "",
    ].filter(Boolean).join("、");
    lines.push(tail ? `${head}（${tail}）` : head);
  }
  if (!lines.length) {
    lines.push(restaurant.priceRange
      ? `価格帯 ${restaurant.priceRange}（昼夜の区別がないため、予算判定には使っていません）`
      : "料金は要確認");
  }
  const { source, checkedOn } = restaurant.mealPricing ?? {};
  if (source || checkedOn)
    lines.push(`料金の出典：${source ?? "未掲載"}${checkedOn ? `／確認日：${checkedOn}` : ""}`);
  return lines;
}

// 個室の人数表示。個室ごとの定員があればタイプ別に、なければ集約表記のまま出す。
export function roomCapacityLabel(restaurant: Restaurant): string {
  if (restaurant.privateRooms?.length) {
    return restaurant.privateRooms
      .map((room) => {
        const range = room.min === room.max
          ? `${room.max}名`
          : `${room.min}〜${room.max}名`;
        const name = [room.label, room.seatType].filter(Boolean).join("・");
        return name ? `${name} ${range}` : range;
      })
      .join("、");
  }
  return restaurant.privateRoomCapacity;
}
