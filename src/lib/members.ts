import { supabase } from "./supabase.ts";

export const memberProfileUnavailable =
  "現在プロフィール登録を受け付けていません。時間をおいて再度お試しください";

export const memberColumns = "id,initials,occupation,region,is_founding_member,free_period_ends_on";

export interface MemberProfile {
  id: string;
  initials: string | null;
  occupation: string | null;
  region: string | null;
  is_founding_member: boolean;
  free_period_ends_on: string | null;
}

export function isMissingColumn(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error &&
    (error.code === "42703" || error.code === "PGRST204");
}

export async function loadMemberProfile(id: string) {
  if (!supabase) throw new Error(memberProfileUnavailable);
  const { data, error } = await supabase.from("user_profiles")
    .select(memberColumns).eq("id", id).maybeSingle().overrideTypes<MemberProfile, { merge: false }>();
  if (isMissingColumn(error)) throw new Error(memberProfileUnavailable);
  if (error) throw new Error("プロフィールを取得できませんでした。");
  return data;
}

export const reviewStatusLabels = {
  pending: "審査中",
  published: "公開中",
  hidden: "非表示",
  rejected: "非表示",
};

export type ReviewStatus = keyof typeof reviewStatusLabels;

export interface ReviewSummary {
  id: string;
  comment: string;
  status: ReviewStatus;
  restaurant: { name: string } | null;
}

export const reviewSummaryColumns = "id,comment,status,restaurant:restaurants(name)";
