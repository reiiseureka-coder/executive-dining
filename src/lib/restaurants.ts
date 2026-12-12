import { restaurants as samples } from "../data/mockData.ts";
import type { Restaurant } from "../types/index.ts";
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
};

function score(value: unknown) {
  return typeof value === "number" && value >= 1 && value <= 5 ? value : null;
}

export function toRestaurant(row: RestaurantRow): Restaurant {
  const specs = row.business_specs;
  return {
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

const fallback: RestaurantListing = { restaurants: samples, source: "sample" };

export async function getRestaurants(client = supabase): Promise<RestaurantListing> {
  if (!client) return fallback;

  try {
    const restaurants: Restaurant[] = [];
    const pageSize = 100;
    for (let offset = 0; ;) {
      const { data, count, error } = await client
        .from("restaurants")
        .select(RESTAURANT_COLUMNS, { count: "exact" })
        .eq("status", "published")
        .order("created_at")
        .order("id")
        .range(offset, offset + pageSize - 1)
        .overrideTypes<RestaurantRow[], { merge: false }>();
      if (error || !data) return fallback;
      restaurants.push(...data.map(toRestaurant));
      if (!data.length || (count !== null && restaurants.length >= count)) break;
      // The server can cap responses below the requested page size.
      offset += data.length;
    }
    return { restaurants, source: "database" };
  } catch {
    return fallback;
  }
}
