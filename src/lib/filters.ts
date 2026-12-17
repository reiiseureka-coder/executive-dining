import type { Restaurant } from "../types";
import type { SearchParams } from "./search";

export function changeFilter(params: SearchParams, key: keyof SearchParams, value: string) {
  const next = { ...params, [key]: value };
  if (key === "region" && value) next.area = "";
  if (key === "budget" && value && !next.meal) next.meal = "dinner";
  return next;
}

export function filterOptions(restaurants: Restaurant[], region?: string) {
  const options = (key: "genre" | "privateRoomType" | "region") =>
    [...new Set(restaurants.map(r => r[key]).filter(Boolean))];
  const counts = new Map<string, number>();
  for (const r of restaurants) {
    if (r.area && (!region || region === r.region))
      counts.set(r.area, (counts.get(r.area) ?? 0) + 1);
  }
  const areas = [...counts].sort((a,b) => b[1] - a[1]);
  const regions = options("region");
  const selects: {key: keyof SearchParams; label: string; values: string[]}[] = [
    {key:"area", label:"エリア", values:areas.map(([area]) => area)},
    {key:"party", label:"人数", values:[2,3,4,5,6,7,8,9,10,11,12,14,16,20].map(String)},
    {key:"meal", label:"昼・夜", values:["lunch","dinner"]},
    {key:"budget", label:"1人の予算（昼・夜ごと）", values:["15000","20000","30000","40000"]},
    {key:"privateRoom", label:"個室", values:options("privateRoomType")},
    {key:"genre", label:"料理", values:options("genre")},
  ];
  if (regions.length > 1) selects.push({key:"region", label:"地方", values:regions});
  const toggles: {key: keyof SearchParams; label:string; value:string}[] = [];
  if (restaurants.some(r => r.seatTypes?.includes("椅子席") || r.tags.includes("椅子席")))
    toggles.push({key:"seat", label:"椅子席", value:"椅子席"});
  if (restaurants.some(r => r.stationDirect || r.tags.includes("駅直結")))
    toggles.push({key:"stationDirect", label:"駅直結", value:"1"});
  return {areas, counts, selects, toggles};
}

export function optionLabel(key: string, value: string) {
  switch (key) {
    case "party": return value + "名";
    case "meal": return value === "lunch" ? "ランチ" : "ディナー";
    case "budget": return Number(value).toLocaleString("ja-JP") + "円以内";
    case "stationDirect": return "駅直結";
    default: return value;
  }
}
