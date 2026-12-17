import { Bookmark, MapPin, Star } from "lucide-react";
import type { Restaurant } from "../types";
import { useSavedRestaurants } from "../hooks/useSavedRestaurants";
import { extractParty, judgeBudget, judgeCapacity, type SearchParams } from "../lib/search";
import { estimate, feeText, mealText, operatorOneLiner, periodLabel, periods, roomText, yen } from "../lib/display";
interface RestaurantCardProps {
  restaurant: Restaurant;
  onClick: (id: string) => void;
  featured?: boolean;
  params?: SearchParams;
  reasons?: string[];
  isSample?: boolean;
}

// 一覧カードは比較の単位（P3）。個室区分・人数・予算・駅・評価と件数・
// 運営の一言までをカード内で見比べられる情報密度にする。
// 点数には必ず件数を添え、口コミがない店は運営の初期情報と分けて示す（P4）。

const genericTags = new Set(["個室", "接待", "完全個室", "半個室"]);

export default function RestaurantCard({
  restaurant,
  onClick,
  isSample = true,
  params = {},
  reasons = [],
}: RestaurantCardProps) {
  const { savedIds, toggleSaved } = useSavedRestaurants();
  const saved = savedIds.includes(restaurant.id);
  const oneLiner = operatorOneLiner(restaurant);
  const tags = restaurant.tags.filter((tag) => !genericTags.has(tag)).slice(0, 4);
  const memberCount = restaurant.memberReviewCount ?? 0;
  const party = Number(params.party) || extractParty(params.query ?? "").party;
  const capacity = party && judgeCapacity(restaurant, party);
  const budget = params.budget
    ? judgeBudget(restaurant, Number(params.budget), params.meal, party)
    : undefined;
  const meals = periods.filter(meal => restaurant.mealPricing?.[meal]);
  const warnings = new Set(reasons);
  if (capacity && capacity.verdict === "unknown") warnings.add(`${party}名で使える個室か要確認`);
  if (budget?.verdict === "unknown") {
    warnings.add(`${periodLabel(budget.meal)}の料金が要確認`);
    for (const note of budget.notes) if (note.includes("人数で割る")) warnings.add(note);
  }
  return (
    <article className="restaurant-card dense-card">
      {restaurant.imageUrl && <div className="dense-thumb">
        <button
          className="image-link"
          onClick={() => onClick(restaurant.id)}
          aria-label={`${restaurant.name}の詳細を見る`}
        >
            <img
              src={restaurant.imageUrl}
              alt={`${restaurant.genre}のイメージ写真（店舗の実写ではありません）`}
              loading="lazy"
              onError={(event) => {
                event.currentTarget.style.opacity = "0";
              }}
            />
        </button>
        <span className="image-caption">イメージ写真</span>
      </div>}
      <div className="dense-body">
        <p className="restaurant-kicker">
          {restaurant.genre} <span> / </span> {restaurant.area}
        </p>
        <div className="dense-title-row">
          <button
            className="restaurant-title"
            onClick={() => onClick(restaurant.id)}
          >
            <h3>{restaurant.name}</h3>
          </button>
          <button
            className={`save-button inline-save ${saved ? "is-saved" : ""}`}
            onClick={() => toggleSaved(restaurant.id)}
            aria-pressed={saved}
            aria-label={`${restaurant.name}を${saved ? "候補から外す" : "候補に保存"}`}
          >
            <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
          </button>
        </div>
        {memberCount > 0 && (
          <p className="dense-rating">
            {restaurant.memberRating != null && <>
              <Star size={13} fill="currentColor" aria-hidden="true" />
              <strong>{restaurant.memberRating.toFixed(1)}</strong>
            </>}
            <span>メンバー口コミ {memberCount} 件</span>
          </p>
        )}
        <p className="restaurant-station">
          <MapPin size={13} />
          {restaurant.nearestStation}
          {restaurant.stationWalkMinutes != null &&
            ` 徒歩${restaurant.stationWalkMinutes}分`}
        </p>
        <div className="dense-facts">
          <span className="fact-room">{roomText(restaurant)}</span>
          {meals.length ? meals.map(meal => (
            <span className="fact-budget" key={meal}>
              {periodLabel(meal)} {mealText(restaurant, meal)}／追加料金：{feeText(restaurant, meal)}
            </span>
          )) : <span className="fact-budget">{estimate(restaurant) || "料金は要確認"}</span>}
          {capacity && capacity.verdict === "ok" && <strong>{party}名は定員内</strong>}
          {budget?.verdict === "within" && budget.totalPerPerson != null &&
            <strong>予算内 1人{yen(budget.totalPerPerson)}〜</strong>}
          {warnings.size > 0 && <strong>要確認：{[...warnings].join("、")}</strong>}
        </div>
        {oneLiner && <p className="dense-oneliner">{oneLiner}</p>}
        {tags.length > 0 && (
          <ul className="dense-tags" aria-label="特徴">
            {tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        )}
        {isSample && <p className="sample-caption">店舗情報・予算はサンプル</p>}
      </div>
    </article>
  );
}
