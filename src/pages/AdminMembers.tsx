import { useEffect, useState, type FormEvent } from "react";
import {
  isMissingColumn, memberColumns, reviewStatusLabels, reviewSummaryColumns,
  type MemberProfile, type ReviewStatus, type ReviewSummary,
} from "../lib/members";
import { fetchPages, supabase } from "../lib/supabase";

const control = "rounded-lg border border-slate-300 bg-white px-3 py-2";
const button = `${control} disabled:opacity-50`;
const panel = "space-y-3 rounded-lg border border-slate-200 bg-white p-4";

type ReviewFilter = Exclude<ReviewStatus, "rejected">;

interface ModerationReview extends ReviewSummary {
  author_initials: string | null;
  author_occupation: string | null;
  author_region: string | null;
  price_spent: string | null;
  rating: number;
  occasion?: string | null;
  party_size?: number | null;
}

const moderationColumns = `${reviewSummaryColumns},author_initials,author_occupation,author_region,price_spent,rating`;

async function loadModerationReviews(filter: ReviewFilter) {
  const client = supabase;
  if (!client) return [];
  const load = (columns: string) => fetchPages((from, to) => client.from("reviews")
    .select(columns)
    .in("status", filter === "hidden" ? ["hidden", "rejected"] : [filter])
    .order("created_at", { ascending: false }).order("id")
    .range(from, to).overrideTypes<ModerationReview[], { merge: false }>());
  try {
    return await load(`${moderationColumns},occasion,party_size`);
  } catch (error) {
    if (isMissingColumn(error)) return load(moderationColumns);
    throw error;
  }
}

export function AdminReviews() {
  const [filter, setFilter] = useState<ReviewFilter>("pending");
  return (
    <section aria-labelledby="review-management" className="space-y-4">
      <h2 id="review-management" className="text-xl">口コミ審査</h2>
      <label className="flex items-center gap-3">状態
        <select className={control} value={filter} onChange={(event) => setFilter(event.target.value as ReviewFilter)}>
          <option value="pending">審査中</option>
          <option value="published">公開中</option>
          <option value="hidden">非表示</option>
        </select>
      </label>
      {supabase ? <ModerationList key={filter} filter={filter} /> : <p>口コミ審査はSupabaseに接続した環境で利用できます。</p>}
    </section>
  );
}

function ModerationList({ filter }: { filter: ReviewFilter }) {
  const [rows, setRows] = useState<ModerationReview[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    loadModerationReviews(filter).then((data) => {
      if (active) setRows(data);
    }).catch(() => {
      if (active) setError("口コミ一覧を取得できませんでした。");
    });
    return () => { active = false; };
  }, [filter]);

  async function changeStatus(row: ModerationReview, status: "published" | "hidden") {
    const client = supabase;
    if (!client || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    const update = (next: ReviewStatus) => client.from("reviews").update({ status: next })
      .eq("id", row.id).eq("status", row.status).select("id").maybeSingle();
    try {
      let result = await update(status);
      if (status === "hidden" && result.error?.code === "23514" &&
          result.error.message.includes("reviews_status_check")) {
        result = await update("rejected");
      }
      if (result.error) throw result.error;
      setRows((previous) => previous?.filter(({ id }) => id !== row.id));
      setNotice(result.data ? `口コミを「${reviewStatusLabels[status]}」に変更しました。`
        : "この口コミの状態はすでに変更されています。");
    } catch {
      setError("口コミの状態を変更できませんでした。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && <p role="alert" className="form-error">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {!rows && !error && <p role="status">口コミを読み込み中…</p>}
      {rows?.length === 0 && <p>該当する口コミはありません。</p>}
      {rows?.map((row) => (
        <article key={row.id} className={panel}>
          <h3 className="font-semibold">{row.restaurant?.name ?? "店舗名を取得できません"}</h3>
          <p>{[row.author_initials, row.author_occupation, row.author_region].filter(Boolean).join(" ／ ") || "投稿者情報なし"}</p>
          <p>利用目的 {row.occasion || "—"} ／ 人数 {row.party_size ? `${row.party_size}名` : "—"} ／ 支払い帯 {row.price_spent || "—"}</p>
          <p>評価 {row.rating} / 5</p>
          <p className="whitespace-pre-wrap break-words">{row.comment}</p>
          <div className="flex flex-wrap gap-2">
            {filter !== "published" && <button className={button} disabled={busy} onClick={() => changeStatus(row, "published")}>公開する</button>}
            {filter !== "hidden" && <button className={button} disabled={busy} onClick={() => changeStatus(row, "hidden")}>非表示にする</button>}
          </div>
        </article>
      ))}
    </div>
  );
}

interface ListedMember extends MemberProfile {
  reviewCount: number;
}

async function loadMembers(): Promise<ListedMember[]> {
  const client = supabase;
  if (!client) return [];
  const members = await fetchPages((from, to) => client.from("user_profiles")
    .select(memberColumns).order("id").range(from, to)
    .overrideTypes<MemberProfile[], { merge: false }>());
  if (!members.length) return [];
  const authors = await fetchPages((from, to) => client.from("reviews")
    .select("author_id").not("author_id", "is", null).order("id").range(from, to)
    .overrideTypes<{ author_id: string }[], { merge: false }>());
  const counts = new Map<string, number>();
  for (const { author_id } of authors) counts.set(author_id, (counts.get(author_id) ?? 0) + 1);
  return members.map((member) => ({ ...member, reviewCount: counts.get(member.id) ?? 0 }));
}

export default function AdminMembers() {
  const [members, setMembers] = useState<ListedMember[]>();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    loadMembers().then((data) => {
      if (active) setMembers(data);
    }).catch((failure) => {
      if (active) setError(isMissingColumn(failure)
        ? "メンバー管理にはマイグレーション0009の適用が必要です。"
        : "メンバー一覧を取得できませんでした。");
    });
    return () => { active = false; };
  }, []);

  return (
    <section aria-labelledby="member-management" className="space-y-4">
      <h2 id="member-management" className="text-xl">メンバー</h2>
      {!supabase ? <p>メンバー管理はSupabaseに接続した環境で利用できます。</p>
        : error ? <p role="alert" className="form-error">{error}</p>
          : !members ? <p role="status">メンバーを読み込み中…</p>
            : !members.length ? <p>登録済みのメンバーはいません。</p>
              : members.map((member) => <MemberSettings key={member.id} member={member} />)}
    </section>
  );
}

function MemberSettings({ member }: { member: ListedMember }) {
  const [saved, setSaved] = useState(member);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    const form = new FormData(event.currentTarget);
    const fields = {
      is_founding_member: form.has("founding"),
      free_period_ends_on: String(form.get("endDate")) || null,
    };
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data, error } = await supabase.from("user_profiles").update(fields)
        .eq("id", saved.id)
        .eq("is_founding_member", saved.is_founding_member)
        .filter("free_period_ends_on", saved.free_period_ends_on ? "eq" : "is", saved.free_period_ends_on ?? "null")
        .select(memberColumns).maybeSingle().overrideTypes<MemberProfile, { merge: false }>();
      if (error) throw error;
      if (!data) {
        setError("設定はすでに変更されています。画面を再読み込みして確認してください。");
        return;
      }
      setSaved({ ...data, reviewCount: saved.reviewCount });
      setNotice("メンバー設定を保存しました。");
    } catch {
      setError("メンバー設定を保存できませんでした。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={panel}>
      <h3 className="font-semibold">{saved.initials ?? "イニシャル未登録"}</h3>
      <p>{saved.occupation ?? "職種未登録"} ／ {saved.region ?? "地域未登録"} ／ 投稿口コミ {saved.reviewCount} 件</p>
      <form onSubmit={save} onChange={() => setNotice("")}>
        <fieldset className="flex flex-wrap items-end gap-3" disabled={busy}>
          <label className={control}>
            <input className="mr-2 accent-indigo-700" type="checkbox" name="founding" defaultChecked={saved.is_founding_member} />
            初期メンバー
          </label>
          <label className="grid gap-1">無償期間終了日
            <input className={control} name="endDate" type="date" defaultValue={saved.free_period_ends_on ?? ""} />
          </label>
          <button className={button} type="submit">{busy ? "保存中…" : "設定を保存"}</button>
        </fieldset>
      </form>
      {error && <p role="alert" className="form-error">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </article>
  );
}
