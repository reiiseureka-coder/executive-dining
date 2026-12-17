import { supabase } from "./supabase.ts";

// メンバー口コミ（公開分）の取得と論点チップ（P6・P7）。
// 0009、0008、従来のビューの順で取得する。
export interface MemberReview {
  id: string;
  authorInitials: string;
  authorOccupation: string;
  authorRegion: string;
  authorIsFoundingMember: boolean;
  visitMonth: string;
  rating: number;
  comment: string;
  privateRoomDetail: string;
  priceSpent: string;
  wouldRecommend: boolean | null;
  occasion: string;
  partySize: number | null;
  specs: {
    serviceQuality: number | null;
    quietness: number | null;
    accessEase: number | null;
    confidentiality: number | null;
    ambiance: number | null;
  };
}

type ReviewRow = {
  id: string;
  author_initials: string | null;
  author_occupation: string | null;
  author_region: string | null;
  author_is_founding_member?: boolean;
  visit_month: string | null;
  rating: number;
  service_quality: number | null;
  quietness: number | null;
  access_ease: number | null;
  confidentiality: number | null;
  ambiance: number | null;
  comment: string | null;
  private_room_detail: string | null;
  price_spent: string | null;
  would_recommend: boolean | null;
  occasion?: string | null;
  party_size?: number | null;
};

const baseColumns =
  "id,author_initials,author_occupation,author_region,visit_month,rating,service_quality,quietness,access_ease,confidentiality,ambiance,comment,private_room_detail,price_spent,would_recommend";

function toReview(row: ReviewRow): MemberReview {
  return {
    id: row.id,
    authorInitials: row.author_initials ?? "",
    authorOccupation: row.author_occupation ?? "",
    authorRegion: row.author_region ?? "",
    authorIsFoundingMember: row.author_is_founding_member ?? false,
    visitMonth: row.visit_month ?? "",
    rating: row.rating,
    comment: row.comment ?? "",
    privateRoomDetail: row.private_room_detail ?? "",
    priceSpent: row.price_spent ?? "",
    wouldRecommend: row.would_recommend,
    occasion: row.occasion ?? "",
    partySize: row.party_size ?? null,
    specs: {
      serviceQuality: row.service_quality,
      quietness: row.quietness,
      accessEase: row.access_ease,
      confidentiality: row.confidentiality,
      ambiance: row.ambiance,
    },
  };
}

export async function getMemberReviews(
  restaurantId: string,
  client = supabase,
): Promise<MemberReview[] | null> {
  // 取得失敗は null、本当に0件は []。表示側で区別する。
  if (!client) return null;
  const load = async (columns: string) => {
    const { data, error } = await client
      .from("published_reviews")
      .select(columns)
      .eq("restaurant_id", restaurantId)
      .order("visit_month", { ascending: false })
      .limit(100)
      .overrideTypes<ReviewRow[], { merge: false }>();
    return error || !data ? null : data.map(toReview);
  };
  try {
    return (
      (await load(`${baseColumns},occasion,party_size,author_is_founding_member`)) ??
      (await load(`${baseColumns},occasion,party_size`)) ??
      (await load(baseColumns))
    );
  } catch {
    return null;
  }
}

// 口コミの論点（P7）。初期はキーワード一致で判定し、言及件数を出す。
export const reviewTopics = [
  { key: "room", label: "個室", words: ["個室", "仕切り", "扉", "防音"] },
  { key: "service", label: "接客", words: ["接客", "対応", "丁寧", "気配り"] },
  { key: "quiet", label: "静かさ", words: ["静か", "落ち着", "声が", "聞こえ"] },
  { key: "payment", label: "会計", words: ["会計", "請求書", "領収書", "カード", "支払"] },
  { key: "speed", label: "提供速度", words: ["提供", "テンポ", "待ち", "遅い", "早い"] },
  { key: "food", label: "料理", words: ["料理", "味", "コース", "美味", "おいし"] },
] as const;

export function reviewMatchesTopic(review: MemberReview, topicKey: string) {
  const topic = reviewTopics.find((entry) => entry.key === topicKey);
  if (!topic) return true;
  const text = `${review.comment} ${review.privateRoomDetail}`;
  return topic.words.some((word) => text.includes(word));
}

export function topicCounts(reviews: MemberReview[]) {
  return reviewTopics
    .map((topic) => ({
      ...topic,
      count: reviews.filter((review) => reviewMatchesTopic(review, topic.key))
        .length,
    }))
    .filter(({ count }) => count > 0);
}
