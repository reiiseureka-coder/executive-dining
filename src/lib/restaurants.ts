import { restaurants as samples } from "../data/mockData.ts";
import type { Restaurant, MealPrice, PrivateRoomUnit } from "../types/index.ts";
import { supabase } from "./supabase.ts";

export type RestaurantRow = {
  id: Restaurant["id"];
  name: Restaurant["name"];
  name_en: Restaurant["nameEn"] | null;
  genre: Restaurant["genre"];
  region: Restaurant["region"];
  area: Restaurant["area"];
  address: Restaurant["address"];
  nearest_station: Restaurant["nearestStation"];
  private_room_type: Restaurant["privateRoomType"];
  private_room_detail: Restaurant["privateRoomDetail"] | null;
  course_type: Restaurant["courseType"] | null;
  price_range: Restaurant["priceRange"] | null;
  avg_price_per_person: Restaurant["avgPricePerPerson"];
  avg_rating: Restaurant["avgRating"];
  review_count: Restaurant["reviewCount"];
  business_specs: Record<string, unknown> | null;
  overall_business_score: Restaurant["overallBusinessScore"] | null;
  service_level: Restaurant["serviceLevel"] | null;
  drink_all_inclusive: Restaurant["drinkAllInclusive"] | null;
  payment_methods: Restaurant["paymentMethods"] | null;
  tags: Restaurant["tags"] | null;
  image_url: Restaurant["imageUrl"] | null;
  description: Restaurant["description"] | null;
  recommended_for: Restaurant["recommendedFor"] | null;
  tel: Restaurant["tel"] | null;
  open_hours: Restaurant["openHours"] | null;
  closed_days: Restaurant["closedDays"] | null;
  capacity: Restaurant["capacity"] | null;
  private_room_capacity: Restaurant["privateRoomCapacity"] | null;
  parking_available: Restaurant["parkingAvailable"] | null;
  taxi_ease: Restaurant["taxiEase"] | null;
  dress_code: Restaurant["dressCode"] | null;
  reservation_status: string | null;
  reservation_url: string | null;
  official_url?: string | null;
  smoking_policy: string | null;
  created_at: Restaurant["createdAt"] | null;
  reservation_required: boolean | null;
  // マイグレーション0008の追加列。未適用のDBでは取得自体をフォールバックする
  station_walk_minutes?: number | null;
  receipt_available?: boolean | null;
  invoice_available?: boolean | null;
  suitable_scenes?: string | null;
  unsuitable_scenes?: string | null;
  meal_pricing?: unknown;
  private_rooms?: unknown;
  seat_types?: unknown;
  station_direct?: unknown;
  operator_comment?: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mealPrice(value: unknown): MealPrice | null {
  if (!isRecord(value)) return null;
  const { minPerPerson, extraFees, extraFeesUnknown, drinksIncluded } = value;
  if (
    !(minPerPerson === null || (typeof minPerPerson === "number" && Number.isFinite(minPerPerson))) ||
    typeof extraFeesUnknown !== "boolean" ||
    !(drinksIncluded === null || typeof drinksIncluded === "boolean") ||
    !Array.isArray(extraFees) ||
    !extraFees.every(fee => isRecord(fee) && typeof fee.label === "string" &&
      typeof fee.amount === "number" && Number.isFinite(fee.amount) && fee.amount >= 0 &&
      (fee.per === "room" || fee.per === "person") && typeof fee.required === "boolean")
  ) return null;
  return { minPerPerson, extraFees, extraFeesUnknown, drinksIncluded };
}

function isRoom(room: unknown): room is PrivateRoomUnit {
  return isRecord(room) &&
    typeof room.min === "number" && Number.isSafeInteger(room.min) && room.min > 0 &&
    typeof room.max === "number" && Number.isSafeInteger(room.max) && room.max >= room.min &&
    (room.label === undefined || typeof room.label === "string") &&
    (room.seatType === undefined || typeof room.seatType === "string");
}

function score(value: unknown) {
  return typeof value === "number" && value >= 1 && value <= 5 ? value : null;
}

export function toRestaurant(row: RestaurantRow): Restaurant {
  const specs = row.business_specs;
  return {
    mealPricing: isRecord(row.meal_pricing) ? {
      lunch: mealPrice(row.meal_pricing.lunch),
      dinner: mealPrice(row.meal_pricing.dinner),
    } : null,
    privateRooms: Array.isArray(row.private_rooms) && row.private_rooms.every(isRoom)
      ? row.private_rooms : null,
    seatTypes: Array.isArray(row.seat_types) && row.seat_types.every(seat => typeof seat === "string")
      ? row.seat_types : undefined,
    stationDirect: typeof row.station_direct === "boolean" ? row.station_direct : null,
    id: row.id,
    name: row.name,
    nameEn: row.name_en ?? "",
    genre: row.genre,
    region: row.region,
    area: row.area,
    address: row.address,
    nearestStation: row.nearest_station,
    privateRoomType: row.private_room_type,
    privateRoomDetail: row.private_room_detail ?? "",
    courseType: row.course_type ?? "",
    priceRange: row.price_range ?? "",
    avgPricePerPerson: row.avg_price_per_person,
    avgRating: row.avg_rating,
    reviewCount: row.review_count,
    overallBusinessScore: row.overall_business_score ?? 0,
    serviceLevel: row.service_level ?? 0,
    drinkAllInclusive: row.drink_all_inclusive ?? false,
    paymentMethods: row.payment_methods ?? [],
    tags: row.tags ?? [],
    imageUrl: row.image_url ?? "",
    description: row.description ?? "",
    recommendedFor: row.recommended_for ?? [],
    tel: row.tel ?? "",
    openHours: row.open_hours ?? "",
    closedDays: row.closed_days ?? "",
    capacity: row.capacity ?? 0,
    privateRoomCapacity: row.private_room_capacity ?? "",
    parkingAvailable: row.parking_available ?? false,
    taxiEase: row.taxi_ease ?? 0,
    dressCode: row.dress_code ?? "",
    createdAt: row.created_at ?? "",
    businessSpecs: {
      serviceQuality: score(specs?.service_quality ?? specs?.serviceQuality),
      quietness: score(specs?.quietness),
      accessEase: score(specs?.access_ease ?? specs?.accessEase),
      confidentiality: score(specs?.confidentiality),
      ambiance: score(specs?.ambiance),
    },
    reservationStatus:
      row.reservation_status === "可能" ||
      row.reservation_status === "不可能" ||
      row.reservation_status === "要予約"
        ? row.reservation_status
        : row.reservation_status === null && row.reservation_required === true
          ? "要予約"
          : null,
    reservationUrl: row.reservation_url ?? undefined,
    officialUrl: row.official_url ?? undefined,
    stationWalkMinutes: row.station_walk_minutes ?? null,
    receiptAvailable: row.receipt_available ?? null,
    invoiceAvailable: row.invoice_available ?? null,
    suitableScenes: row.suitable_scenes ?? "",
    unsuitableScenes: row.unsuitable_scenes ?? "",
    operatorComment: row.operator_comment ?? "",
    smokingPolicy:
      row.smoking_policy === "喫煙可" ||
      row.smoking_policy === "喫煙室あり" ||
      row.smoking_policy === "禁煙"
        ? row.smoking_policy
        : null,
  };
}

export type RestaurantListing = {
  restaurants: Restaurant[];
  source: "database" | "sample";
};

export const RESTAURANT_COLUMNS = [
  "id", "name", "name_en", "genre", "region",
  "area", "address", "nearest_station", "private_room_type", "private_room_detail",
  "course_type", "price_range", "avg_price_per_person", "avg_rating", "review_count",
  "business_specs", "overall_business_score", "service_level", "drink_all_inclusive", "payment_methods",
  "tags", "image_url", "description", "recommended_for", "tel",
  "open_hours", "closed_days", "capacity", "private_room_capacity", "parking_available",
  "taxi_ease", "dress_code", "reservation_status", "reservation_url", "smoking_policy",
  "created_at", "reservation_required",
].join(",");

// マイグレーション0008で追加される列。未適用の間は取得に失敗するため、
// 失敗したら通常列だけで取り直し、画面が壊れないようにする。
const previousColumns =
  "station_walk_minutes,receipt_available,invoice_available,suitable_scenes,unsuitable_scenes,operator_comment,official_url";

export const RESTAURANT_EXTENDED_COLUMNS =
  previousColumns + ",meal_pricing,private_rooms,seat_types,station_direct";

const fallback: RestaurantListing = { restaurants: samples, source: "sample" };

type InitialInfoRow = {
  restaurant_id: string;
  summary: string;
  source_service: string;
  source_checked_on: string;
};

// 運営の初期情報とメンバー口コミ集計を店舗に付ける。
// どちらも取得できなければ未設定のまま返し、一覧表示は止めない。
async function attachEditorialData(
  client: NonNullable<typeof supabase>,
  restaurants: Restaurant[],
): Promise<Restaurant[]> {
  const byId = new Map(restaurants.map((restaurant) => [restaurant.id, restaurant]));
  try {
    const { data } = await client
      .from("restaurant_initial_info")
      .select("restaurant_id,summary,source_service,source_checked_on")
      .order("source_checked_on", { ascending: false })
      .limit(500)
      .overrideTypes<InitialInfoRow[], { merge: false }>();
    for (const row of data ?? []) {
      const restaurant = byId.get(row.restaurant_id);
      // RLSにより、メンバー口コミ3件以上の店の初期情報は返らない（自動非表示）
      if (restaurant && !restaurant.initialInfo) {
        restaurant.initialInfo = {
          summary: row.summary,
          sourceService: row.source_service,
          sourceCheckedOn: row.source_checked_on,
        };
      }
    }
  } catch {
    // 初期情報なしで表示を続ける
  }
  try {
    const { data } = await client
      .from("published_reviews")
      .select("restaurant_id,rating")
      .limit(1000)
      .overrideTypes<{ restaurant_id: string; rating: number }[], { merge: false }>();
    const totals = new Map<string, { count: number; sum: number }>();
    for (const row of data ?? []) {
      const entry = totals.get(row.restaurant_id) ?? { count: 0, sum: 0 };
      entry.count += 1;
      entry.sum += row.rating;
      totals.set(row.restaurant_id, entry);
    }
    for (const restaurant of restaurants) {
      const entry = totals.get(restaurant.id);
      restaurant.memberReviewCount = entry?.count ?? 0;
      restaurant.memberRating = entry
        ? Math.round((entry.sum / entry.count) * 10) / 10
        : null;
    }
  } catch {
    // 口コミ集計なしで表示を続ける
  }
  return restaurants;
}

export async function getRestaurants(client = supabase): Promise<RestaurantListing> {
  if (!client) return fallback;

  const load = async (columns: string) => {
    const restaurants: Restaurant[] = [];
    const pageSize = 100;
    for (let offset = 0; ;) {
      const { data, count, error } = await client
        .from("restaurants")
        .select(columns, { count: "exact" })
        .eq("status", "published")
        .order("created_at")
        .order("id")
        .range(offset, offset + pageSize - 1)
        .overrideTypes<RestaurantRow[], { merge: false }>();
      if (error || !data) return null;
      restaurants.push(...data.map(toRestaurant));
      if (!data.length || (count !== null && restaurants.length >= count)) break;
      // The server can cap responses below the requested page size.
      offset += data.length;
    }
    return restaurants;
  };
  try {
    const restaurants =
      (await load(`${RESTAURANT_COLUMNS},${RESTAURANT_EXTENDED_COLUMNS}`)) ??
      (await load(`${RESTAURANT_COLUMNS},${previousColumns}`)) ??
      (await load(RESTAURANT_COLUMNS));
    if (!restaurants) return fallback;
    return {
      restaurants: await attachEditorialData(client, restaurants),
      source: "database",
    };
  } catch {
    return fallback;
  }
}
