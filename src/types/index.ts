export interface BusinessSpecs {
  serviceQuality: number | null;   // 接客の洗練さ (1-5)
  quietness: number | null;        // 静かさ (1-5)
  accessEase: number | null;       // アクセス (1-5)
  confidentiality: number | null;  // 機密性 (1-5)
  ambiance: number | null;         // 雰囲気・格式 (1-5)
}

export interface ExtraFee { label: string; amount: number; per: 'person' | 'room'; required: boolean }
export interface MealPrice {
  minPerPerson: number | null;        // 個室利用に必要なコース最低額/人。null=未確認
  extraFees: ExtraFee[];              // 確認済みの追加料金。空配列=追加料金なしを確認済み
  extraFeesUnknown: boolean;          // 必須追加料金があるが金額不明
  drinksIncluded: boolean | null;     // 飲み物代込みか。不明はnull
}
export interface PrivateRoomUnit { label?: string; min: number; max: number; seatType?: string }

export interface Restaurant {
  mealPricing?: { lunch?: MealPrice | null; dinner?: MealPrice | null } | null;
  privateRooms?: PrivateRoomUnit[] | null;   // 個室ごとの定員
  seatTypes?: string[];                      // 例 ['椅子席'] ['座敷']。未確認は空/undefined
  stationDirect?: boolean | null;            // 駅直結か。未確認はnull
  id: string;
  name: string;
  nameEn: string;
  genre: string;
  region: '関東' | '関西' | '東海' | '九州' | '北海道・東北' | '中国・四国';
  area: string;
  address: string;
  nearestStation: string;
  privateRoomType: '完全個室' | '半個室' | '部屋個室' | 'なし';
  privateRoomDetail: string;
  courseType: string;
  priceRange: string;
  avgPricePerPerson: number | null;
  avgRating: number | null;
  reviewCount: number | null;
  businessSpecs: BusinessSpecs;
  overallBusinessScore: number; // 1-100
  serviceLevel: number;         // 接客レベル ⭐️ 1-5
  drinkAllInclusive: boolean;   // 飲み放題
  paymentMethods: string[];     // 支払い方法
  tags: string[];
  imageUrl: string;
  description: string;
  recommendedFor: string[];
  tel: string;
  openHours: string;
  closedDays: string;
  capacity: number;
  privateRoomCapacity: string;
  parkingAvailable: boolean;
  taxiEase: number; // タクシーの捕まえやすさ (1-5)
  dressCode: string;
  reservationStatus: '可能' | '不可能' | '要予約' | null;
  reservationUrl?: string;
  officialUrl?: string;
  smokingPolicy: '喫煙可' | '喫煙室あり' | '禁煙' | null;
  createdAt: string;
  // 運営の初期情報（メンバー口コミとは別枠。口コミ3件以上で非表示になる）
  initialInfo?: { summary: string; sourceService: string; sourceCheckedOn: string } | null;
  // メンバー口コミの集計（公開口コミから算出。運営評価とは分けて表示する）
  memberReviewCount?: number;
  memberRating?: number | null;
  // 以下はマイグレーション0008で追加する項目。未適用・未入力の店では undefined / null
  stationWalkMinutes?: number | null;
  receiptAvailable?: boolean | null;
  invoiceAvailable?: boolean | null;
  suitableScenes?: string;
  unsuitableScenes?: string;
  operatorComment?: string;
}

export interface Review {
  id: string;
  restaurantId: string;
  author: string;
  authorRole: string;
  date: string;
  rating: number;
  serviceQuality: number;
  quietness: number;
  accessEase: number;
  confidentiality: number;
  ambiance: number;
  comment: string;
  privateRoomDetail: string;
  priceSpent: string;
  occasion: string;
  partySize?: number | null;
  wouldRecommend: boolean;
  helpfulCount: number;
}

export interface AIAnalysis {
  businessScore: number;
  summary: string;
  pros: string[];
  cons: string[];
  recommendedScenes: string[];
  confidentialityNote: string;
  executiveSuitability: '最適' | '適切' | '条件付き' | '不適';
}

export interface AIAccessGuide {
  nearestStations: { name: string; line: string; exit: string; walkTime: number }[];
  taxiAdvice: string;
  driverInstruction: string;
  accessNote: string;
}

// ユーザーランク
export type UserRank = 'ブロンズ' | 'シルバー' | 'ゴールド' | 'ルビー';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  rank: UserRank;
  createdAt: string;
}

export type Page = 'home' | 'search' | 'detail' | 'admin' | 'about' | 'company' | 'compare' | 'profile';
