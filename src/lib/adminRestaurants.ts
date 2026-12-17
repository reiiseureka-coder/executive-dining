import { reviews } from '../data/mockData.ts';
import type { Restaurant } from '../types/index.ts';
import { getRestaurants, RESTAURANT_COLUMNS, toRestaurant, type RestaurantRow } from './restaurants.ts';
import { fetchPages, supabase } from './supabase.ts';

export type Status = 'draft' | 'published' | 'withdrawn';
export const statusLabels: Record<Status, string> = {
  draft: '下書き', published: '公開中', withdrawn: '取り下げ',
};

export type RestaurantForm = Omit<Restaurant, 'id' | 'avgRating' | 'reviewCount' | 'overallBusinessScore' | 'createdAt'> & {
  receiptAvailable: boolean | null;
};

export type InitialInfo = {
  id: string;
  restaurant_id: string;
  summary: string;
  source_service: string;
  source_checked_on: string;
};
export type InitialInfoFields = Omit<InitialInfo, 'id' | 'restaurant_id'>;

export type AdminRestaurant = {
  restaurant: Restaurant;
  status: Status;
  updatedAt: string | null;
  receiptAvailable: boolean | null;
  publishedReviewCount: number;
  initialInfo: InitialInfo[];
};
type AdminRow = RestaurantRow & {
  status: Status;
  updated_at: string | null;
  receipt_available: boolean | null;
};
const columns = `${RESTAURANT_COLUMNS},status,updated_at,receipt_available`;
const infoColumns = 'id,restaurant_id,summary,source_service,source_checked_on';
const storageKey = 'executive-dining:admin-restaurants:v1';

export function filterRestaurants(rows: AdminRestaurant[], name: string, status: string, area: string) {
  const query = name.trim().normalize('NFKC').toLowerCase();
  return rows.filter(({ restaurant, status: rowStatus }) =>
    restaurant.name.normalize('NFKC').toLowerCase().includes(query)
    && (!status || rowStatus === status)
    && (!area || restaurant.area === area),
  );
}

export function normalizeRestaurantName(name: string) {
  return name.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, '');
}

export function hasDuplicateRestaurantName(name: string, existingNames: string[]) {
  const normalized = normalizeRestaurantName(name);
  return Boolean(normalized) && existingNames.some((existing) => normalizeRestaurantName(existing) === normalized);
}

export function restaurantFieldOptions(rows: AdminRestaurant[], key: 'area' | 'priceRange') {
  const values = [...new Set(rows.map(({ restaurant }) => restaurant[key].trim()).filter(Boolean))];
  if (key === 'area') return values.sort((a, b) => a.localeCompare(b, 'ja'));
  const firstAmount = (value: string) => {
    const match = value.replace(/,/g, '').match(/\d+/);
    return match ? Number(match[0]) : Number.POSITIVE_INFINITY;
  };
  return values.sort((a, b) => firstAmount(a) - firstAmount(b) || a.localeCompare(b, 'ja'));
}

export function initialInfoVisibility(row: AdminRestaurant) {
  if (!row.initialInfo.length) return '未登録';
  return row.status === 'published' && row.publishedReviewCount < 3 ? '表示中' : '非表示';
}

export function missingRestaurantFields(form: RestaurantForm) {
  const required = {
    name: '店舗名（日本語）', genre: '料理ジャンル', region: '地方',
    area: 'エリア', address: '住所', nearestStation: '最寄り駅',
    privateRoomType: '個室タイプ', priceRange: '価格帯（表示用）',
  } as const;
  return (Object.keys(required) as (keyof typeof required)[])
    .filter((key) => !form[key].trim())
    .map((key) => required[key]);
}

function fromRow(row: AdminRow, publishedReviewCount = 0, initialInfo: InitialInfo[] = []): AdminRestaurant {
  return {
    restaurant: toRestaurant(row), status: row.status, updatedAt: row.updated_at,
    receiptAvailable: row.receipt_available, publishedReviewCount, initialInfo,
  };
}

export async function loadAdminRestaurants(client = supabase, storage?: Storage): Promise<AdminRestaurant[]> {
  if (!client) {
    try {
      const stored = JSON.parse((storage ?? globalThis.localStorage)?.getItem(storageKey) ?? 'null');
      if (Array.isArray(stored)) return stored;
    } catch {
      // Use samples if browser storage is unavailable.
    }
    const { restaurants } = await getRestaurants(null);
    return restaurants.map((restaurant) => ({
      restaurant, status: 'published', updatedAt: null, receiptAvailable: null,
      publishedReviewCount: reviews.filter((review) => review.restaurantId === restaurant.id).length,
      initialInfo: [],
    }));
  }

  const loadRestaurantRows = async () => {
    const query = (selectedColumns: string) => (from: number, to: number) =>
      client.from('restaurants').select(selectedColumns).order('id')
        .range(from, to).overrideTypes<AdminRow[], { merge: false }>();
    try {
      return await fetchPages(
        query(
          `${columns},official_url,station_walk_minutes,invoice_available,suitable_scenes,unsuitable_scenes,operator_comment,meal_pricing,private_rooms`,
        ),
      );
    } catch {
      // 追加列（0007・0008）未適用の間も管理画面を使えるようにする
      try {
        return await fetchPages(
          query(`${columns},official_url,meal_pricing,private_rooms`),
        );
      } catch {
        try {
          return await fetchPages(query(`${columns},official_url`));
        } catch {
          return fetchPages(query(columns));
        }
      }
    }
  };
  const [rows, publishedReviews, info] = await Promise.all([
    loadRestaurantRows(),
    fetchPages((from, to) => client.from('reviews').select('restaurant_id').eq('status', 'published')
      .order('id').range(from, to).overrideTypes<{ restaurant_id: string | null }[], { merge: false }>()),
    fetchPages((from, to) => client.from('restaurant_initial_info').select(infoColumns)
      .order('created_at').order('id').range(from, to).overrideTypes<InitialInfo[], { merge: false }>()),
  ]);
  const counts = new Map<string, number>();
  const infoByRestaurant = new Map<string, InitialInfo[]>();
  for (const { restaurant_id: id } of publishedReviews) {
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  for (const item of info) {
    const list = infoByRestaurant.get(item.restaurant_id) ?? [];
    list.push(item);
    infoByRestaurant.set(item.restaurant_id, list);
  }
  return rows.map((row) => fromRow(row, counts.get(row.id), infoByRestaurant.get(row.id)));
}

export type SaveAdminRestaurantResult = {
  rows: AdminRestaurant[];
  saved: AdminRestaurant;
  warning?: string;
};

function isMissingExtendedColumn(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const detail = error as { code?: string; message?: string; details?: string; hint?: string };
  const text = [detail.message, detail.details, detail.hint].filter(Boolean).join(' ');
  const columns = [
    'official_url', 'station_walk_minutes', 'invoice_available',
    'suitable_scenes', 'unsuitable_scenes', 'operator_comment',
    'meal_pricing', 'private_rooms',
  ];
  return columns.some((column) => text.includes(column))
    && ['42703', 'PGRST204'].includes(detail.code ?? '');
}

async function saveRestaurantRow(
  rows: AdminRestaurant[], row: AdminRestaurant | undefined, status: Status,
  form: RestaurantForm | undefined, client: typeof supabase, storage?: Storage,
) {
  const id = row?.restaurant.id ?? crypto.randomUUID();
  if (form) form = { ...form, name: form.name.trim(), area: form.area.trim() };
  let saved: AdminRestaurant;
  let warning: string | undefined;
  if (client) {
    const values = form ? {
      name: form.name, name_en: form.nameEn, genre: form.genre, region: form.region,
      area: form.area, address: form.address, nearest_station: form.nearestStation,
      private_room_type: form.privateRoomType, private_room_detail: form.privateRoomDetail,
      course_type: form.courseType, price_range: form.priceRange, avg_price_per_person: form.avgPricePerPerson,
      business_specs: form.businessSpecs, service_level: form.serviceLevel || null,
      drink_all_inclusive: form.drinkAllInclusive, payment_methods: form.paymentMethods,
      tags: form.tags, image_url: form.imageUrl, description: form.description,
      recommended_for: form.recommendedFor, tel: form.tel, open_hours: form.openHours,
      closed_days: form.closedDays, capacity: form.capacity, private_room_capacity: form.privateRoomCapacity,
      parking_available: form.parkingAvailable, taxi_ease: form.taxiEase || null, dress_code: form.dressCode,
      reservation_status: form.reservationStatus ?? null, reservation_required: form.reservationStatus === '要予約',
      reservation_url: form.reservationUrl || null, smoking_policy: form.smokingPolicy ?? null,
      receipt_available: form.receiptAvailable,
      ...(form.officialUrl?.trim() ? { official_url: form.officialUrl.trim() } : {}),
      // 0008の追加列は入力がある場合だけ送り、未適用DBでは外して再保存する
      ...(form.stationWalkMinutes != null
        ? { station_walk_minutes: form.stationWalkMinutes }
        : {}),
      ...(form.invoiceAvailable != null
        ? { invoice_available: form.invoiceAvailable }
        : {}),
      ...(form.suitableScenes?.trim()
        ? { suitable_scenes: form.suitableScenes.trim() }
        : {}),
      ...(form.unsuitableScenes?.trim()
        ? { unsuitable_scenes: form.unsuitableScenes.trim() }
        : {}),
      ...(form.operatorComment?.trim()
        ? { operator_comment: form.operatorComment.trim() }
        : {}),
      // 0010の追加列。入力がある場合だけ送り、未適用DBでは外して再保存する
      ...(form.mealPricing ? { meal_pricing: form.mealPricing } : {}),
      ...(form.privateRooms?.length ? { private_rooms: form.privateRooms } : {}),
    } : {};
    const runQuery = (valuesToSave: typeof values) => {
      let query = row
        ? client.from('restaurants').update({ ...valuesToSave, status }).eq('id', id).eq('status', row.status)
        : client.from('restaurants').insert({ ...valuesToSave, id, status });
      if (row) {
        query = row.updatedAt
          ? query.eq('updated_at', row.updatedAt)
          : query.is('updated_at', null);
      }
      const extended = [
        'official_url', 'station_walk_minutes', 'invoice_available',
        'suitable_scenes', 'unsuitable_scenes', 'operator_comment',
        'meal_pricing', 'private_rooms',
      ].filter((column) => column in valuesToSave);
      const selectedColumns = extended.length
        ? `${columns},${extended.join(',')}`
        : columns;
      return query.select(selectedColumns).single().overrideTypes<AdminRow, { merge: false }>();
    };
    let { data, error } = await runQuery(values);
    if (error && isMissingExtendedColumn(error)) {
      const valuesWithoutExtended = { ...values };
      for (const column of [
        'official_url', 'station_walk_minutes', 'invoice_available',
        'suitable_scenes', 'unsuitable_scenes', 'operator_comment',
        'meal_pricing', 'private_rooms',
      ]) {
        delete valuesWithoutExtended[column as keyof typeof valuesWithoutExtended];
      }
      ({ data, error } = await runQuery(valuesWithoutExtended));
      if (!error && data) {
        warning = '店舗情報は保存しましたが、公式URL・駅徒歩・インボイス対応・向く/向かない場面・運営の一言・料金の構造化データ・個室ごとの定員は保存できませんでした。DBに追加列のマイグレーション（0007・0008・0010）を適用した後、もう一度入力してください。';
      }
    }
    if (error || !data) throw new Error('店舗を保存できませんでした。最新の状態を確認してください。');
    saved = fromRow(data, row?.publishedReviewCount, row?.initialInfo);
  } else {
    const updatedAt = new Date().toISOString();
    if (form) {
      const { receiptAvailable, ...fields } = form;
      saved = {
        restaurant: { ...row?.restaurant, ...fields, id, avgRating: row?.restaurant.avgRating ?? 0,
          reviewCount: row?.restaurant.reviewCount ?? 0, overallBusinessScore: row?.restaurant.overallBusinessScore ?? 0,
          createdAt: row?.restaurant.createdAt ?? updatedAt },
        status, updatedAt, receiptAvailable,
        publishedReviewCount: row?.publishedReviewCount ?? 0, initialInfo: row?.initialInfo ?? [],
      };
    } else if (row) {
      saved = { ...row, status, updatedAt };
    } else {
      throw new Error('店舗情報がありません。');
    }
  }
  const next = row ? rows.map((item) => item.restaurant.id === id ? saved : item) : [...rows, saved];
  if (!client) (storage ?? globalThis.localStorage).setItem(storageKey, JSON.stringify(next));
  return { rows: next, saved, warning };
}

export function saveAdminRestaurant(
  rows: AdminRestaurant[], row: AdminRestaurant | undefined, form: RestaurantForm, status: Status,
  client = supabase, storage?: Storage,
) {
  return saveRestaurantRow(rows, row, status, form, client, storage);
}

export async function changeRestaurantStatus(
  rows: AdminRestaurant[], row: AdminRestaurant, confirm: (message: string) => boolean,
  client = supabase, storage?: Storage,
) {
  if (row.status === 'withdrawn') return rows;
  const status = row.status === 'published' ? 'draft' : 'published';
  if (!confirm(`「${row.restaurant.name}」を${statusLabels[status]}に切り替えますか？`)) return rows;
  if (status === 'published') {
    const missing = missingRestaurantFields({ ...row.restaurant, receiptAvailable: row.receiptAvailable });
    if (missing.length) throw new Error(`編集フォームで入力してください。${missing.join('、')}`);
  }
  return (await saveRestaurantRow(rows, row, status, undefined, client, storage)).rows;
}

export async function saveAdminRestaurantWithInitialInfo(
  rows: AdminRestaurant[], row: AdminRestaurant | undefined, form: RestaurantForm, status: Status,
  info?: InitialInfoFields, infoId?: string,
  client = supabase, storage?: Storage,
): Promise<SaveAdminRestaurantResult> {
  const result = await saveAdminRestaurant(rows, row, form, status, client, storage);
  if (!info) return result;
  try {
    const nextRows = await saveInitialInfo(result.rows, result.saved, info, infoId, client, storage);
    const saved = nextRows.find((item) => item.restaurant.id === result.saved.restaurant.id) ?? result.saved;
    return { rows: nextRows, saved, warning: result.warning };
  } catch {
    const initialInfoWarning = '店舗情報は保存しましたが、初期情報は保存できませんでした。初期情報欄からもう一度保存してください。';
    return {
      ...result,
      warning: [result.warning, initialInfoWarning].filter(Boolean).join(' '),
    };
  }
}

export async function saveInitialInfo(
  rows: AdminRestaurant[], row: AdminRestaurant, info: InitialInfoFields, id?: string,
  client = supabase, storage?: Storage,
) {
  const record = { ...info, id: id ?? crypto.randomUUID(), restaurant_id: row.restaurant.id };
  if (client) {
    const query = id
      ? client.from('restaurant_initial_info').update(info).eq('id', id).eq('restaurant_id', record.restaurant_id)
      : client.from('restaurant_initial_info').insert(record);
    const { data, error } = await query.select('id').single();
    if (error || !data) throw new Error('初期情報を保存できませんでした。');
  }
  const next = rows.map((item) => item.restaurant.id === record.restaurant_id ? {
    ...item, initialInfo: id
      ? item.initialInfo.map((entry) => entry.id === id ? record : entry)
      : [...item.initialInfo, record],
  } : item);
  if (!client) (storage ?? globalThis.localStorage).setItem(storageKey, JSON.stringify(next));
  return next;
}
