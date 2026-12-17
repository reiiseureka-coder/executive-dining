import { capacityRanges } from "./capacity.ts";
import type { Restaurant } from "../types/index.ts";

// 目的プリセット（P1）
// 掲載50店規模では条件を細かく組み合わせるほど0件になりやすいため、
// 会食の目的ごとに「条件の組み合わせ」を運営側で用意し、1タップで適用する。
// 条件は実データで充足率の高い項目（個室区分・タグ・予算目安）だけを使う。
export interface PurposePreset {
  key: string;
  label: string;
  description: string;
  // 適用される条件の説明（チップ表示用）
  conditions: string[];
  matches: (restaurant: Restaurant) => boolean;
}

const hasTag = (restaurant: Restaurant, tags: string[]) =>
  tags.some((tag) => restaurant.tags.includes(tag));

const partitionedRoom = (restaurant: Restaurant) =>
  restaurant.privateRoomType === "完全個室" ||
  restaurant.privateRoomType === "部屋個室";

export const purposePresets: PurposePreset[] = [
  {
    key: "first-meeting",
    label: "駅近・駅直結の個室",
    description: "駅近または駅直結で、完全個室か部屋個室がある店",
    conditions: ["完全個室・部屋個室", "駅近・駅直結"],
    matches: (restaurant) =>
      partitionedRoom(restaurant) && (restaurant.stationDirect === true || hasTag(restaurant, ["駅近", "駅直結"])),
  },
  {
    key: "executive",
    label: "完全個室のホテル・老舗・料亭",
    description: "ホテル・老舗・料亭のいずれかに該当し、完全個室がある店",
    conditions: ["完全個室", "ホテル・老舗・料亭"],
    matches: (restaurant) =>
      restaurant.privateRoomType === "完全個室" &&
      hasTag(restaurant, ["ホテル", "老舗", "料亭"]),
  },
  {
    key: "quiet",
    label: "2名から使える完全個室",
    description: "個室の最小利用人数が2名以下の店",
    conditions: ["完全個室", "2名から使える個室"],
    matches: (restaurant) =>
      restaurant.privateRoomType === "完全個室" &&
      capacityRanges(restaurant).some(({ min }) => min <= 2),
  },
  {
    key: "overseas",
    label: "名古屋らしい料理の個室",
    description: "名古屋めし・うなぎ・ひつまぶしのいずれかのタグがあり、個室がある店",
    conditions: ["個室あり", "名古屋めし・うなぎ・ひつまぶし"],
    matches: (restaurant) =>
      restaurant.privateRoomType !== "なし" &&
      hasTag(restaurant, ["名古屋めし", "うなぎ", "ひつまぶし"]),
  },
  {
    key: "team",
    label: "予算目安15,000円以内",
    description: "1人あたりの平均単価が15,000円以内の店",
    conditions: ["平均単価の目安15,000円以内"],
    matches: (restaurant) =>
      restaurant.avgPricePerPerson !== null && restaurant.avgPricePerPerson > 0 &&
      restaurant.avgPricePerPerson <= 15000,
  },
];

export function findPreset(key?: string): PurposePreset | undefined {
  return purposePresets.find((preset) => preset.key === key);
}

export function presetCounts(
  restaurants: Restaurant[],
): { preset: PurposePreset; count: number }[] {
  return purposePresets
    .map((preset) => ({
      preset,
      count: restaurants.filter((restaurant) => preset.matches(restaurant))
        .length,
    }))
    .filter(({ count }) => count > 0);
}
