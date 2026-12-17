import type { Restaurant } from "../types/index.ts";
import { capacityRanges } from "./capacity.ts";
import { capacityText, feeText, periodLabel, periods, yen } from "./display.ts";

export function buildShareText(selected: Restaurant[], url: string, firstId?: string) {
  const entries = selected.map(r => {
    const confirmed: string[] = [r.privateRoomType];
    const checks: string[] = [];
    if (capacityRanges(r).length) confirmed.push(capacityText(r));
    else checks.push("定員要確認");
    for (const meal of periods) {
      const label = periodLabel(meal);
      const price = r.mealPricing?.[meal];
      const min = price?.minPerPerson;
      if (min && min > 0) confirmed.push(`${label}の食事代 1人${yen(min)}〜`);
      else checks.push(`${label}の料金要確認`);
      if (!price || price.extraFeesUnknown) checks.push(`${label}の追加料金要確認`);
      if (price?.extraFees.length) confirmed.push(`${label}の追加料金：${feeText(r, meal)}`);
      if (price && price.drinksIncluded == null) checks.push(`${label}の飲み物代要確認`);
    }
    return [
      `${r.name}${firstId && firstId === r.id ? "（第一候補）" : ""}`,
      confirmed.filter(Boolean).join("／"),
      checks.length && "確認する点：" + checks.join("、"),
    ].filter(Boolean).join("\n");
  });
  return [...entries, url].join("\n\n");
}
