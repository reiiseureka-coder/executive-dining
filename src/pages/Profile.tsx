import { useEffect, useState, type FormEvent } from "react";
import type { UserProfile } from "../types";
import type { User } from "@supabase/supabase-js";
import { useAuth } from "../contexts/auth";
import {
  isMissingColumn, loadMemberProfile, memberColumns, memberProfileUnavailable,
  reviewStatusLabels, reviewSummaryColumns, type MemberProfile, type ReviewSummary,
} from "../lib/members";
import { fetchPages, supabase } from "../lib/supabase";

const occupations = [
  "経営者・役員", "部長・マネージャー", "営業", "専門職（士業・コンサルタント等）",
  "秘書・アシスタント", "その他",
];
const regions = ["名古屋", "東京", "大阪", "その他"];

export default function Profile() {
  const { user, profile: account, loading, signInWithGoogle } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function login() {
    setBusy(true);
    setError("");
    try {
      await signInWithGoogle();
    } catch {
      setError("ログインを開始できませんでした。時間をおいて再度お試しください。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-width profile-page py-8 space-y-6">
      <h1 className="text-3xl">プロフィール</h1>
      {loading ? <p role="status">ログイン状態を確認中…</p> : user ? (
        <MemberDetails key={user.id} user={user} account={account?.id === user.id ? account : null} />
      ) : (
        <section className="space-y-3">
          <p>プロフィールの登録や投稿した口コミの確認にはログインが必要です。</p>
          {supabase ? (
            <>
              <button className="primary-button" disabled={busy} onClick={login}>Googleでログイン</button>
              <p className="quiet-label">
                ログインすることで、<a className="underline" href="/terms.html" target="_blank" rel="noreferrer">利用規約</a>
                と<a className="underline" href="/privacy.html" target="_blank" rel="noreferrer">プライバシーポリシー</a>に同意したものとみなします。
              </p>
            </>
          ) : <p className="sample-notice">ログイン機能は準備中です。</p>}
          {error && <p role="alert" className="form-error">{error}</p>}
        </section>
      )}
    </div>
  );
}

function MemberDetails({ user, account }: { user: User; account: UserProfile | null }) {
  const [profile, setProfile] = useState<MemberProfile | null>();
  const [profileError, setProfileError] = useState("");
  const [rank, setRank] = useState("Standard");
  const [reviews, setReviews] = useState<ReviewSummary[]>();
  const [reviewsError, setReviewsError] = useState(false);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;

    loadMemberProfile(user.id).then((data) => {
      if (active) setProfile(data);
    }).catch((error: Error) => {
      if (active) {
        if (error.message !== memberProfileUnavailable) setProfileError(error.message);
        setProfile(null);
      }
    });

    const loadRank = async () => {
      const { data } = await client.from("current_user_rank").select("rank")
        .eq("user_id", user.id).maybeSingle();
      if (active && (data?.rank === "Premium" || data?.rank === "Executive")) setRank(data.rank);
    };
    const loadReviews = async () => {
      const data = await fetchPages((from, to) => client.from("reviews").select(reviewSummaryColumns)
        .eq("author_id", user.id).order("created_at", { ascending: false }).order("id")
        .range(from, to).overrideTypes<ReviewSummary[], { merge: false }>());
      if (active) setReviews(data);
    };
    void loadRank().catch(() => {});
    void loadReviews().catch(() => { if (active) setReviewsError(true); });
    return () => { active = false; };
  }, [user.id]);

  return (
    <>
      <section className="space-y-3">
        <p>現在のランク <strong>{rank}</strong></p>
        {profile?.is_founding_member && (
          <p><span className="founding-member">初期メンバー</span>
            {profile.free_period_ends_on && (
              <> 有料プラン無償期間終了日 <time dateTime={profile.free_period_ends_on}>{profile.free_period_ends_on}</time></>
            )}
          </p>
        )}
        {profileError && <p role="alert" className="form-error">{profileError}</p>}
        {profile === undefined ? <p role="status">プロフィールを読み込み中…</p>
          : !profileError && (
            <ProfileForm user={user} account={account} profile={profile} onSave={(data) => {
              setProfile(data);
              setProfileError("");
            }} />
          )}
      </section>
      <section className="space-y-3">
        <h2 className="text-xl">投稿した口コミ</h2>
        {reviewsError ? <p role="alert">口コミ一覧を取得できませんでした。</p>
          : !reviews ? <p role="status">口コミを読み込み中…</p>
            : !reviews.length ? <p>投稿した口コミはありません。</p>
              : <ul className="space-y-3">
                {reviews.map((review) => (
                  <li key={review.id} className="border border-slate-200 bg-white p-4">
                    <p><strong>{review.restaurant?.name ?? "店舗名を取得できません"}</strong> ／ {reviewStatusLabels[review.status]}</p>
                    <p className="line-clamp-2 whitespace-pre-line">{review.comment}</p>
                  </li>
                ))}
              </ul>}
      </section>
    </>
  );
}

function ProfileForm({ user, account, profile, onSave }: {
  user: User;
  account: UserProfile | null;
  profile: MemberProfile | null;
  onSave: (profile: MemberProfile) => void;
}) {
  const savedOccupation = profile?.occupation ?? "";
  const [occupation, setOccupation] = useState(
    savedOccupation && !occupations.includes(savedOccupation) ? "その他" : savedOccupation,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    const fields = new FormData(event.currentTarget);
    const initials = String(fields.get("initials")).trim();
    const customOccupation = String(fields.get("customOccupation") ?? "").trim();
    const region = String(fields.get("region"));
    setError("");
    setNotice("");
    if (!initials || !occupation || !regions.includes(region)) {
      setError("イニシャル・職種・地域を入力してください。");
      return;
    }

    setBusy(true);
    try {
      const { data, error } = await supabase.from("user_profiles").upsert({
        id: user.id,
        email: account?.email ?? user.email ?? "",
        display_name: account?.displayName ?? user.user_metadata.full_name ?? user.user_metadata.name ?? initials,
        avatar_url: account ? account.avatarUrl ?? null : user.user_metadata.avatar_url ?? null,
        initials,
        occupation: occupation === "その他" ? customOccupation || occupation : occupation,
        region,
      }).select(memberColumns).single().overrideTypes<MemberProfile, { merge: false }>();
      if (isMissingColumn(error)) {
        setError(memberProfileUnavailable);
      } else {
        if (error) throw error;
        onSave(data);
        setNotice("プロフィールを保存しました。");
      }
    } catch {
      setError("プロフィールを保存できませんでした。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="review-form max-w-xl" onSubmit={save} onChange={() => setNotice("")}>
      <fieldset disabled={busy} className="space-y-4">
        <label className="block">イニシャル（必須）
          <input name="initials" required maxLength={12} placeholder="例：T.H." defaultValue={profile?.initials ?? ""} />
        </label>
        <label className="block">職種（必須）
          <select name="occupation" required value={occupation} onChange={(event) => setOccupation(event.target.value)}>
            <option value="">選択してください</option>
            {occupations.map((option) => <option key={option}>{option}</option>)}
          </select>
        </label>
        {occupation === "その他" && (
          <label className="block">職種の自由入力（任意）
            <input name="customOccupation" maxLength={80} defaultValue={occupations.includes(savedOccupation) ? "" : savedOccupation} />
          </label>
        )}
        <label className="block">地域（必須）
          <select name="region" required defaultValue={profile?.region ?? ""}>
            <option value="">選択してください</option>
            {regions.map((option) => <option key={option}>{option}</option>)}
          </select>
        </label>
        <button className="primary-button" type="submit">{busy ? "保存中…" : "プロフィールを保存"}</button>
      </fieldset>
      {error && <p role="alert" className="form-error">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </form>
  );
}
