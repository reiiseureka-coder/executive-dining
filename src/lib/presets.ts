import type { Restaurant } from "../types/index.ts";
import { capacityRanges } from "./capacity.ts";

// 目的プリセット（P1）
// 掲載50店規模では条件を細かく組み合わせるほど0件になりやすいため、
// 会食の目的ごとに「条件の組み合わせ」を運営側で用意し、1タップで適用する。
// 条件は実データで充足率の高い項目（個室区分・タグ・個室の人数）だけを使う。
// 料金は平均単価では判定しない。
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
    label: "初回の商談",
    description: "仕切りのある個室で、駅から迷わず着ける店",
    conditions: ["完全個室・部屋個室", "駅近・駅直結"],
    matches: (restaurant) =>
      partitionedRoom(restaurant) && hasTag(restaurant, ["駅近", "駅直結"]),
  },
  {
    key: "executive",
    label: "役員・目上のゲスト",
    description: "完全個室で、格式のある店",
    conditions: ["完全個室", "ホテル・老舗・料亭"],
    matches: (restaurant) =>
      restaurant.privateRoomType === "完全個室" &&
      hasTag(restaurant, ["ホテル", "老舗", "料亭"]),
  },
  {
    key: "quiet",
    label: "静かに話したい",
    description: "完全個室で、少人数でも使える店",
    conditions: ["完全個室", "2名から使える個室"],
    // 掲載店の大半が完全個室のため、個室の最小人数でも絞る
    matches: (restaurant) =>
      restaurant.privateRoomType === "完全個室" &&
      capacityRanges(restaurant).some(({ min }) => min <= 2),
  },
  {
    key: "overseas",
    label: "海外ゲスト",
    description: "ホテル内か、名古屋らしい料理の店",
    conditions: ["個室あり", "ホテル・名古屋めし・うなぎ・ひつまぶし"],
    matches: (restaurant) =>
      restaurant.privateRoomType !== "なし" &&
      hasTag(restaurant, ["ホテル", "名古屋めし", "うなぎ", "ひつまぶし"]),
  },
  {
    key: "team",
    label: "社内の懇親",
    description: "大人数でも使える個室のある店",
    conditions: ["個室あり", "14名以上で使える個室"],
    // 料金は平均単価で判定しない（通常の予算検索と基準をそろえる）。
    // 人数の融通が利くことを条件そのものにする。
    matches: (restaurant) =>
      restaurant.privateRoomType !== "なし" &&
      capacityRanges(restaurant).some(({ max }) => max >= 14),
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
