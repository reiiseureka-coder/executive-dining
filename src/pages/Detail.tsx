import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  MapPin,
  ArrowUpRight,
  Check,
  Save,
  Lock,
  Phone,
  Scale,
  Map as MapIcon,
} from "lucide-react";
import type { Page } from "../types";
import type { SearchParams } from "../lib/search";
import { reviews as allReviews } from "../data/mockData";
import { useRestaurants } from "../hooks/useRestaurants";
import { useSavedRestaurants } from "../hooks/useSavedRestaurants";
import { useAuth } from "../contexts/auth";
import { isMissingColumn, loadMemberProfile, type MemberProfile } from "../lib/members";
import { supabase } from "../lib/supabase";
import { readDraft } from "../lib/drafts";
import SampleNotice from "../components/SampleNotice";
import { priceDetailLines, priceLabel, roomCapacityLabel } from "../lib/display";
import StarRating from "../components/StarRating";
import {
  getMemberReviews,
  reviewMatchesTopic,
  topicCounts,
  type MemberReview,
} from "../lib/reviews";
interface DetailProps {
  restaurantId: string;
  params?: SearchParams;
  onNavigate: (page: Page, id?: string, params?: SearchParams) => void;
}
const initialDraft = {
  rating: 0,
  comment: "",
  occasion: "",
  partySize: "",
  privateRoomDetail: "",
  priceSpent: "",
};
const occasionOptions = [
  "初回の商談",
  "役員・目上のゲストとの会食",
  "取引先との会食",
  "海外ゲストとの会食",
  "社内の懇親",
  "その他",
];
const priceBandOptions = [
  "〜10,000円",
  "10,001〜15,000円",
  "15,001〜20,000円",
  "20,001〜30,000円",
  "30,001円〜",
];
const specLabels = {
  serviceQuality: "接客",
  quietness: "静かさ",
  accessEase: "アクセス",
  confidentiality: "機密性",
  ambiance: "雰囲気",
};
export default function Detail({ restaurantId, params = {}, onNavigate }: DetailProps) {
  const fromCompare = params.from === "compare" || Boolean(params.compare);
  const goBack = () => {
    if (fromCompare) {
      onNavigate("compare", undefined, { compare: params.compare });
    } else {
      const searchParams = { ...params };
      delete searchParams.from;
      delete searchParams.compare;
      onNavigate("search", undefined, searchParams);
    }
  };
  const listing = useRestaurants();
  const isSample = listing?.source === "sample";
  const restaurant = listing?.restaurants.find((entry) => entry.id === restaurantId);
  const reviews = allReviews.filter(
    (entry) => isSample && entry.restaurantId === restaurantId,
  );
  const { savedIds, toggleSaved, storageWarning } = useSavedRestaurants();
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id;
  const [profileResult, setProfileResult] = useState<{
    id: string;
    profile?: MemberProfile | null;
    error?: string;
  }>();
  const currentProfile = profileResult?.id === userId ? profileResult : undefined;
  const member = currentProfile?.profile;
  const canPost = Boolean(member?.initials?.trim() && member.occupation?.trim() && member.region?.trim());
  const [submitting, setSubmitting] = useState(false);
  const submissionInProgress = useRef(false);
  const [submittedBy, setSubmittedBy] = useState<string>();
  const draftKey = `executive-dining:review-draft:${restaurantId}`;
  const [draft, setDraft] = useState(() => readDraft(draftKey, initialDraft));
  const [tab, setTab] = useState<"info" | "reviews" | "write">("info");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [memberReviews, setMemberReviews] = useState<MemberReview[] | null>(null);
  const [topic, setTopic] = useState("");
  useEffect(() => {
    if (isSample) return;
    let cancelled = false;
    getMemberReviews(restaurantId).then((rows) => {
      if (!cancelled) setMemberReviews(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [restaurantId, isSample]);
  useEffect(() => {
    if (tab !== "write" || !userId || isSample) return;
    let active = true;
    loadMemberProfile(userId).then((profile) => {
      if (active) setProfileResult({ id: userId, profile });
    }).catch((error: Error) => {
      if (active) setProfileResult({ id: userId, error: error.message });
    });
    return () => { active = false; };
  }, [userId, isSample, tab]);

  if (!listing)
    return (
      <p className="page-width empty-state" role="status">店舗を読み込み中…</p>
    );
  if (!restaurant)
    return (
      <div className="page-width empty-state">
        <h1>店舗が見つかりませんでした</h1>
        <p>URLをご確認いただくか、お店の一覧から探してください。</p>
        <button className="primary-button" onClick={goBack}>
          {fromCompare ? "比較表に戻る" : "お店の一覧へ"}
        </button>
      </div>
    );
  const saved = savedIds.includes(restaurantId);
  const update = (key: keyof typeof initialDraft, value: string | number) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setFeedback("");
    setError("");
  };
  function saveDraft() {
    setError("");
    setFeedback("");
    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
      setFeedback("このブラウザに下書きを保存しました。");
    } catch {
      setError("下書きを保存できませんでした。入力内容はこの画面に残っています。");
    }
  }

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !userId || !member || !canPost || submissionInProgress.current) return;
    setFeedback("");
    setError("");
    const partySize = Number(draft.partySize);
    if (!draft.comment.trim() || !Number.isInteger(draft.rating) || draft.rating < 1 || draft.rating > 5 ||
        !occasionOptions.includes(draft.occasion) || !Number.isInteger(partySize) ||
        partySize < 1 || partySize > 100 || !priceBandOptions.includes(draft.priceSpent)) {
      setError("本文・総合評価・利用目的・人数・1人あたりの支払い帯を入力してください。");
      return;
    }

    submissionInProgress.current = true;
    setSubmitting(true);
    const fields = {
      restaurant_id: restaurantId,
      author_id: userId,
      author_initials: member.initials,
      author_occupation: member.occupation,
      author_region: member.region,
      status: "pending",
      rating: draft.rating,
      comment: draft.comment.trim(),
      private_room_detail: draft.privateRoomDetail.trim() || null,
      price_spent: draft.priceSpent,
    };
    try {
      const first = await supabase.from("reviews").insert({
        ...fields, occasion: draft.occasion, party_size: partySize,
      });
      // 追加列がない場合、DBは行を作成していないので従来の列だけで再送できる。
      const result = isMissingColumn(first.error) ? await supabase.from("reviews").insert(fields) : first;
      if (result.error) throw result.error;
      setSubmittedBy(userId);
      setDraft(initialDraft);
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // 口コミの送信は完了している。
      }
    } catch {
      setError("口コミを送信できませんでした。時間をおいて再度お試しください。");
    } finally {
      submissionInProgress.current = false;
      setSubmitting(false);
    }
  }
  return (
    <div className="page-width detail-page">
      <div className="detail-navigation">
        <button className="text-link" onClick={goBack}>
          <ArrowLeft size={16} />
          {fromCompare ? "比較表に戻る" : "条件を保って一覧に戻る"}
        </button>
        <button
          className={`outline-button ${saved ? "saved-detail" : ""}`}
          aria-pressed={saved}
          onClick={() => toggleSaved(restaurantId)}
        >
          <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
          {saved ? "候補に保存済み" : "候補に保存"}
        </button>
      </div>
      {isSample && <SampleNotice />}
      {storageWarning && (
        <p role="status" className="form-error">
          {storageWarning}
        </p>
      )}
      <section className="detail-heading">
        <div>
          <p className="restaurant-kicker">
            {restaurant.genre} / {restaurant.area}
          </p>
          <h1>{restaurant.name}</h1>
          <p className="detail-name-en">{restaurant.nameEn}</p>
          <p className="restaurant-station">
            <MapPin size={14} />
            {restaurant.nearestStation}
            {restaurant.stationWalkMinutes != null &&
              ` 徒歩${restaurant.stationWalkMinutes}分`}
            <a
              className="map-link"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${restaurant.name} ${restaurant.address}`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              地図で見る
            </a>
          </p>
          {!isSample &&
            restaurant.memberReviewCount != null &&
            restaurant.memberReviewCount > 0 &&
            restaurant.memberRating != null && (
              <p className="dense-rating detail-rating">
                <strong>{restaurant.memberRating.toFixed(1)}</strong>
                <span>メンバー口コミ {restaurant.memberReviewCount} 件</span>
              </p>
            )}
          <div className="detail-summary">
            <span>
              <small>{isSample ? "個室の例" : "個室"}</small>
              {restaurant.privateRoomType}
            </span>
            <span>
              <small>{isSample ? "料金の例" : "料金"}</small>
              {priceLabel(restaurant)}
            </span>
          </div>
          {isSample && (
            <p className="sample-caption">
              価格・設備はサンプルで、現在の営業情報ではありません。
            </p>
          )}
        </div>
        {restaurant.imageUrl && (
          <figure>
            <img
              src={restaurant.imageUrl}
              alt={`${restaurant.genre}のイメージ写真。店舗の実写ではありません。`}
            />
            <figcaption>イメージ写真</figcaption>
          </figure>
        )}
      </section>
      {!isSample && (
        <section className="decision-summary" aria-label="個室と料金">
          <h2>個室と料金</h2>
          <dl>
            <div>
              <dt>個室</dt>
              <dd>
                {restaurant.privateRoomType}
                {roomCapacityLabel(restaurant) &&
                  `（${roomCapacityLabel(restaurant)}）`}
                {restaurant.privateRoomDetail &&
                  `。${restaurant.privateRoomDetail}`}
              </dd>
            </div>
            <div>
              <dt>料金</dt>
              <dd>
                {priceDetailLines(restaurant).map((line) => (
                  <span key={line} style={{ display: "block" }}>{line}</span>
                ))}
                {restaurant.courseType && <span style={{ display: "block" }}>{restaurant.courseType}</span>}
              </dd>
            </div>
            <div>
              <dt>会計</dt>
              <dd>
                {[
                  restaurant.paymentMethods.length
                    ? restaurant.paymentMethods.join("・")
                    : null,
                  restaurant.receiptAvailable === true
                    ? "領収書対応可"
                    : restaurant.receiptAvailable === false
                      ? "領収書対応不可"
                      : null,
                  restaurant.invoiceAvailable === true
                    ? "インボイス対応"
                    : restaurant.invoiceAvailable === false
                      ? "インボイス未対応"
                      : null,
                ]
                  .filter(Boolean)
                  .join("／") || "未確認（予約時に店舗へ確認）"}
              </dd>
            </div>
            <div>
              <dt>アクセス</dt>
              <dd>
                {restaurant.nearestStation}
                {restaurant.stationWalkMinutes != null &&
                  ` 徒歩${restaurant.stationWalkMinutes}分`}
                {restaurant.address && `／${restaurant.address}`}
              </dd>
            </div>
            {(restaurant.suitableScenes || restaurant.recommendedFor.length > 0) && (
              <div>
                <dt>向いている場面</dt>
                <dd>
                  {restaurant.suitableScenes ||
                    restaurant.recommendedFor.join("・")}
                </dd>
              </div>
            )}
            {restaurant.unsuitableScenes && (
              <div>
                <dt>向いていない場面・注意点</dt>
                <dd>{restaurant.unsuitableScenes}</dd>
              </div>
            )}
          </dl>
        </section>
      )}
      <nav className="detail-tabs" aria-label="店舗詳細メニュー">
        {[
          { key: "info", label: "店舗情報" },
          { key: "reviews", label: isSample ? `口コミ例（${reviews.length}）` : memberReviews?.length ? `メンバー口コミ（${memberReviews.length}）` : "メンバー口コミ" },
          { key: "write", label: "口コミを書く" },
        ].map(({ key, label }) => (
          <button
            key={key}
            aria-current={tab === key ? "page" : undefined}
            onClick={() => setTab(key as typeof tab)}
          >
            {label}
          </button>
        ))}
      </nav>
      {tab === "info" && (
        <div className="detail-columns">
          <div className="detail-main">
            {!isSample && restaurant.initialInfo && (
              <section className="detail-section initial-info">
                <h2>お店について</h2>
                <p>{restaurant.initialInfo.summary}</p>
              </section>
            )}
            {(restaurant.description?.trim() || isSample) && (
              <section className="detail-section">
                <h2>店舗紹介</h2>
                {restaurant.description?.trim() && <p>{restaurant.description}</p>}
                {isSample && (
                  <p className="sample-caption">
                    説明文は動作確認用の例です。実店舗による掲載承認や取材に基づく情報ではありません。
                  </p>
                )}
              </section>
            )}
            <section className="detail-section">
              <h2>個室・コース・営業時間など</h2>
              <dl className="details-list">
                {[
                  ["個室", restaurant.privateRoomDetail],
                  ["人数", roomCapacityLabel(restaurant)],
                  ["コース", restaurant.courseType],
                  ["支払い", restaurant.paymentMethods.join("・")],
                  ["服装", restaurant.dressCode],
                  ["喫煙", restaurant.smokingPolicy],
                  ["予約", restaurant.reservationStatus],
                  ["営業時間", restaurant.openHours],
                  ["定休日", restaurant.closedDays],
                  ["住所", restaurant.address],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value || "未掲載"}</dd>
                  </div>
                ))}
              </dl>
              {isSample && (
                <p className="sample-caption">この欄の情報はすべてサンプルです。</p>
              )}
            </section>
            {(isSample ||
              (restaurant.memberReviewCount != null && restaurant.memberReviewCount > 0) ||
              Object.values(restaurant.businessSpecs).some((value) => value !== null)) && (
              <section className="detail-section">
                <h2>{isSample ? "評価の表示例" : "評価"}</h2>
                {!isSample &&
                  restaurant.memberReviewCount != null &&
                  restaurant.memberReviewCount > 0 &&
                  restaurant.memberRating != null && (
                    <p>
                      {`メンバー評価 ${restaurant.memberRating.toFixed(1)}（口コミ ${restaurant.memberReviewCount} 件）`}
                    </p>
                  )}
                {isSample && (
                  <p className="sample-caption">
                    実際の利用者評価ではありません。店舗間の優劣を示すものではありません。
                  </p>
                )}
                {Object.values(restaurant.businessSpecs).some((value) => value !== null) && (
                  <>
                    {!isSample && (
                      <p className="sample-caption">軸別評価は運営の目安で、利用者評価ではありません。</p>
                    )}
                    <div className="sample-scores">
                      {Object.entries(restaurant.businessSpecs)
                        .filter(([, value]) => value !== null)
                        .map(([key, value]) => (
                          <div key={key}>
                            <span>{specLabels[key as keyof typeof specLabels]}</span>
                            <meter
                              min={0}
                              max={5}
                              value={value ?? 0}
                              aria-label={`${specLabels[key as keyof typeof specLabels]}の評価`}
                            />
                            <span>{`${value} / 5`}</span>
                          </div>
                        ))}
                    </div>
                  </>
                )}
              </section>
            )}
            {!isSample && (
              <section className="detail-section freshness-section">
                <h2>最終確認日</h2>
                <p>
                  {restaurant.initialInfo
                    ? `運営確認日：${restaurant.initialInfo.sourceCheckedOn}（出典：${restaurant.initialInfo.sourceService}）`
                    : "運営確認日は未掲載です。"}
                  価格・営業時間・個室条件は変わることがあります。予約前に店舗の公式情報でご確認ください。
                </p>
                <a
                  className="text-link"
                  href={`mailto:rei.is.eureka@gmail.com?subject=${encodeURIComponent(`掲載情報の誤り報告：${restaurant.name}`)}`}
                >
                  閉店・移転・価格改定など、情報の誤りを報告する
                </a>
              </section>
            )}
          </div>
          <aside className="detail-aside">
            <h2>予約前に店舗へ確認すること</h2>
            <ul>
              {[
                "人数・日時と個室の空き",
                "個室料・サービス料を含む総額",
                "アレルギー・食事制限への対応",
                "席の仕切りと音の通り方",
                "変更・キャンセルの期限と料金",
              ].map((item) => (
                <li key={item}>
                  <Check size={14} />
                  {item}
                </li>
              ))}
            </ul>
            <a
              className="outline-button"
              href={`https://www.google.com/search?q=${encodeURIComponent(`${restaurant.name} ${restaurant.area} 公式サイト`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              公式情報を検索
              <ArrowUpRight size={15} />
            </a>
            <p className="sample-caption">
              Google検索へ移動します。予約の受付・空席確認は行っていません。
            </p>
          </aside>
        </div>
      )}
      {tab === "reviews" && (
        <section className="review-section">
          {isSample ? (
            <>
              <h2>口コミの表示サンプル</h2>
              <p className="sample-caption">
                以下は架空の投稿例です。実際の来店・評価の記録ではありません。
              </p>
              {reviews.length ? (
                reviews.map((review) => (
                  <article key={review.id} className="review-example">
                    <div>
                      <strong>{review.author}（サンプル）</strong>
                      <span>{review.date}</span>
                    </div>
                    <StarRating value={review.rating} readonly size={15} />
                    <p>{review.comment}</p>
                    {review.privateRoomDetail && (
                      <p className="review-room">
                        <Lock size={13} />
                        {review.privateRoomDetail}
                      </p>
                    )}
                    <small>利用シーン例：{review.occasion}</small>
                  </article>
                ))
              ) : (
                <div className="empty-state">
                  <p>このお店の口コミサンプルはありません。</p>
                </div>
              )}
            </>
          ) : (
            <>
              <h2>メンバー口コミ{memberReviews?.length ? `（${memberReviews.length}件）` : ""}</h2>
              {memberReviews === null ? (
                <div className="empty-state">
                  <p>口コミを取得できませんでした。時間をおいて再度ご覧ください。</p>
                </div>
              ) : memberReviews.length === 0 ? (
                <div className="empty-state">
                  <p>
                    このお店のメンバー口コミはまだありません。
                    {restaurant.initialInfo
                      ? "「お店について」を店舗情報タブに掲載しています。"
                      : ""}
                  </p>
                </div>
              ) : (
                <>
                  <div className="topic-chips" aria-label="口コミの論点">
                    <button
                      className={topic === "" ? "active" : ""}
                      aria-pressed={topic === ""}
                      onClick={() => setTopic("")}
                    >
                      すべて（{memberReviews.length}）
                    </button>
                    {topicCounts(memberReviews).map((entry) => (
                      <button
                        key={entry.key}
                        className={topic === entry.key ? "active" : ""}
                        aria-pressed={topic === entry.key}
                        onClick={() =>
                          setTopic(topic === entry.key ? "" : entry.key)
                        }
                      >
                        {entry.label}（{entry.count}）
                      </button>
                    ))}
                  </div>
                  {memberReviews
                    .filter((review) => reviewMatchesTopic(review, topic))
                    .map((review) => (
                      <article key={review.id} className="review-example">
                        <div>
                          <div className="review-author">
                            <strong>{review.authorInitials || "メンバー"}</strong>
                            <span>{[review.authorOccupation, review.authorRegion].filter(Boolean).join(" ／ ")}</span>
                            {review.authorIsFoundingMember && <span className="founding-member">初期メンバー</span>}
                          </div>
                          {review.visitMonth && (
                            <span>{`${review.visitMonth.slice(0, 7).replace("-", "年")}月訪問`}</span>
                          )}
                        </div>
                        <StarRating value={review.rating} readonly size={15} />
                        <p className="review-context">
                          {[
                            review.occasion,
                            review.partySize ? `${review.partySize}名` : null,
                            review.priceSpent
                              ? `1人あたり ${review.priceSpent}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" ／ ")}
                        </p>
                        <p>{review.comment}</p>
                        {review.privateRoomDetail && (
                          <p className="review-room">
                            <Lock size={13} />
                            {review.privateRoomDetail}
                          </p>
                        )}
                      </article>
                    ))}
                </>
              )}
            </>
          )}
        </section>
      )}
      {tab === "write" && (
        <section className="review-section">
          <h2>口コミを書く</h2>
          {submittedBy && submittedBy === userId ? (
            <p role="status">口コミを受け付けました。審査後に公開されます。</p>
          ) : authLoading ? (
            <p role="status">ログイン状態を確認中…</p>
          ) : !userId ? (
            <p>口コミの投稿には<a className="underline" href="#/profile">ログイン</a>が必要です。</p>
          ) : isSample ? (
            <p>サンプル店舗には口コミを投稿できません。</p>
          ) : !currentProfile ? (
            <p role="status">プロフィールを確認中…</p>
          ) : currentProfile.error ? (
            <p role="alert" className="form-error">{currentProfile.error}</p>
          ) : !canPost ? (
            <p>投稿前に<a className="underline" href="#/profile">プロフィール</a>でイニシャル・職種・地域を登録してください。</p>
          ) : (
            <form className="review-form" onSubmit={submitReview}>
              <p className="sample-caption">口コミにはプロフィールのイニシャル・職種・地域が掲載されます。下書きはこのブラウザに保存できます。</p>
              <fieldset disabled={submitting} className="review-fields space-y-5">
                <fieldset>
                  <legend>総合評価（必須）</legend>
                  <StarRating
                    value={draft.rating}
                    onChange={(value) => update("rating", value)}
                    size={26}
                  />
                </fieldset>
                <div className="review-form-row">
                  <label>
                    利用目的（必須）
                    <select
                      required
                      value={draft.occasion}
                      onChange={(event) => update("occasion", event.target.value)}
                    >
                      <option value="">選択してください</option>
                      {occasionOptions.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    人数（必須）
                    <input
                      required
                      type="number"
                      min={1}
                      max={100}
                      value={draft.partySize}
                      onChange={(event) => update("partySize", event.target.value)}
                      placeholder="例：4"
                    />
                  </label>
                </div>
                <label>
                  本文（必須）
                  <span className="review-prompt">
                    店内の静かさはどうでしたか。会計はしやすかったですか（請求書払い・領収書・カード可否）。
                    どんな場面に向いていますか／向いていませんか。
                  </span>
                  <textarea
                    required
                    rows={5}
                    maxLength={5000}
                    value={draft.comment}
                    onChange={(event) => update("comment", event.target.value)}
                  />
                </label>
                <label>
                  個室について
                  <span className="review-prompt">個室の仕切りはどの程度でしたか（完全個室／半個室／隣の声の聞こえ方）。</span>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={draft.privateRoomDetail}
                    onChange={(event) =>
                      update("privateRoomDetail", event.target.value)
                    }
                  />
                </label>
                <label>
                  1人あたりの支払い帯（必須・飲み物やサービス料込み）
                  <select
                    required
                    value={draft.priceSpent}
                    onChange={(event) => update("priceSpent", event.target.value)}
                  >
                    <option value="">選択してください</option>
                    {priceBandOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
                <div className="flex flex-wrap gap-3">
                  <button className="primary-button" type="submit">{submitting ? "送信中…" : "審査に送信する"}</button>
                  <button className="outline-button" type="button" onClick={saveDraft}>
                    <Save size={16} />
                    下書きをこのブラウザに保存
                  </button>
                </div>
              </fieldset>
              {error && <p role="alert" className="form-error">{error}</p>}
              {feedback && <p role="status" className="sample-notice">{feedback}</p>}
            </form>
          )}
        </section>
      )}
      <nav className="detail-action-bar" aria-label="店舗アクション">
        <button
          aria-pressed={saved}
          onClick={() => toggleSaved(restaurantId)}
        >
          <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
          {saved ? "保存済み" : "保存"}
        </button>
        <button
          onClick={() =>
            onNavigate(
              "compare",
              undefined,
              { compare: [restaurantId, ...savedIds.filter((id) => id !== restaurantId)].slice(0, 3).join(",") },
            )
          }
        >
          <Scale size={18} />
          比較
        </button>
        {restaurant.tel ? (
          <a href={`tel:${restaurant.tel.replace(/[^0-9+]/g, "")}`}>
            <Phone size={18} />
            電話
          </a>
        ) : (
          <span className="action-disabled">
            <Phone size={18} />
            電話
          </span>
        )}
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${restaurant.name} ${restaurant.address}`)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MapIcon size={18} />
          地図
        </a>
      </nav>
    </div>
  );
}
