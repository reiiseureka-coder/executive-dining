import { Bookmark, MapPin, Star } from "lucide-react";
import type { Restaurant } from "../types";
import { useSavedRestaurants } from "../hooks/useSavedRestaurants";
import { operatorOneLiner } from "../lib/display";
interface RestaurantCardProps {
  restaurant: Restaurant;
  onClick: (id: string) => void;
  featured?: boolean;
  isSample?: boolean;
  notice?: string;
}

// 一覧カードは比較の単位（P3）。個室区分・人数・予算・駅・評価と件数・
// 運営の一言までをカード内で見比べられる情報密度にする。
// 点数には必ず件数を添え、口コミがない店は運営の初期情報と分けて示す（P4）。

const genericTags = new Set(["個室", "接待", "完全個室", "半個室"]);

export default function RestaurantCard({
  restaurant,
  onClick,
  isSample = true,
  notice,
}: RestaurantCardProps) {
  const { savedIds, toggleSaved } = useSavedRestaurants();
  const saved = savedIds.includes(restaurant.id);
  const oneLiner = operatorOneLiner(restaurant);
  const tags = restaurant.tags.filter((tag) => !genericTags.has(tag)).slice(0, 4);
  const memberCount = restaurant.memberReviewCount ?? 0;
  const budget = restaurant.priceRange
    ? restaurant.priceRange
    : restaurant.avgPricePerPerson === null || restaurant.avgPricePerPerson <= 0
      ? "料金は要確認"
      : `目安 ¥${restaurant.avgPricePerPerson.toLocaleString()} / 人`;
  return (
    <article className="restaurant-card dense-card">
      <div className="dense-thumb">
        <button
          className="image-link"
          onClick={() => onClick(restaurant.id)}
          aria-label={`${restaurant.name}の詳細を見る`}
        >
          {restaurant.imageUrl ? (
            <img
              src={restaurant.imageUrl}
              alt={`${restaurant.genre}のイメージ写真（店舗の実写ではありません）`}
              loading="lazy"
              onError={(event) => {
                event.currentTarget.style.opacity = "0";
              }}
            />
          ) : (
            <span className="thumb-placeholder" aria-hidden="true">
              {restaurant.genre.slice(0, 1)}
            </span>
          )}
        </button>
        {restaurant.imageUrl && <span className="image-caption">イメージ写真</span>}
      </div>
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
        <p className="dense-rating">
          {memberCount > 0 && restaurant.memberRating != null ? (
            <>
              <Star size={13} fill="currentColor" aria-hidden="true" />
              <strong>{restaurant.memberRating.toFixed(1)}</strong>
              <span>メンバー口コミ {memberCount} 件</span>
            </>
          ) : (
            <span>メンバー口コミ 0 件</span>
          )}
        </p>
        <p className="restaurant-station">
          <MapPin size={13} />
          {restaurant.nearestStation}
          {restaurant.stationWalkMinutes != null &&
            ` 徒歩${restaurant.stationWalkMinutes}分`}
        </p>
        <div className="dense-facts">
          <span className="fact-room">
            {restaurant.privateRoomType}
            {restaurant.privateRoomCapacity &&
              `（${restaurant.privateRoomCapacity}）`}
          </span>
          <span className="fact-budget">{budget}</span>
          {notice && <span className="fact-notice">{notice}</span>}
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
