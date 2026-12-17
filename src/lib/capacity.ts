import type { Restaurant } from "../types/index.ts";

type Range = { min: number; max: number };

export function parseCapacityRanges(text = ""): Range[] {
  const ranges: Range[] = [];
  const normalized = text.normalize("NFKC").replace(/\s+/g, "").replace(/[×xX*]\d+室/g, "");
  const pattern = /最大(\d+)[名人]|(\d+)[名人]まで|(\d+)[名人]?[〜~–-](\d+)?[名人]?|(\d+)[名人]/g;
  for (const [, upper, until, lower, end, exact] of normalized.matchAll(pattern)) {
    const min = Number(lower ?? exact ?? 1);
    const max = Number(upper ?? until ?? end ?? exact ?? Infinity);
    if (min > 0 && min <= max) ranges.push({ min, max });
  }
  return ranges;
}

export function capacityRanges(restaurant: Restaurant): Range[] {
  return restaurant.privateRooms?.length
    ? restaurant.privateRooms.map(({ min, max }) => ({ min, max }))
    : parseCapacityRanges(restaurant.privateRoomCapacity);
}
