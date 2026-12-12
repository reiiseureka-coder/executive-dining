import { useState } from "react";
import { ArrowRight, Search as SearchIcon } from "lucide-react";
import type { Page } from "../types";
import type { SearchParams } from "../lib/search";
import { useRestaurants } from "../hooks/useRestaurants";
import RestaurantCard from "../components/RestaurantCard";
import SampleNotice from "../components/SampleNotice";
import { presetCounts } from "../lib/presets";
interface HomeProps {
  onNavigate: (
    page: Page,
    restaurantId?: string,
    params?: SearchParams,
  ) => void;
}
export default function Home({ onNavigate }: HomeProps) {
  const [query, setQuery] = useState("");
  const listing = useRestaurants();
  const restaurants = listing?.restaurants ?? [];
  const isSample = listing?.source === "sample";
  const nagoyaAreaCounts = [...restaurants
    .filter((restaurant) => restaurant.address.includes("名古屋市"))
    .reduce((counts, restaurant) => {
      const area = restaurant.area.trim();
      if (area) counts.set(area, (counts.get(area) ?? 0) + 1);
      return counts;
    }, new Map<string, number>())]
    .sort(([areaA, countA], [areaB, countB]) => countB - countA || areaA.localeCompare(areaB, "ja"));
  const nagoyaAreas = nagoyaAreaCounts.slice(0, 4).map(([area]) => area).join("・");
  const nagoyaCount = nagoyaAreaCounts.reduce((sum, [, count]) => sum + count, 0);
  const presets = presetCounts(restaurants);
  return (
    <>
      <section className="home-hero page-width">
        <div className="hero-copy">
          <h1>会食のお店を探す</h1>
          <p className="hero-description">
            個室・予算・アクセスを確かめて、落ち着いて大切な話ができるお店を探せます。
          </p>
          <form
            className="hero-search"
            onSubmit={(event) => {
              event.preventDefault();
              onNavigate("search", undefined, { query: query.trim() });
            }}
          >
            <label className="sr-only" htmlFor="home-query">
              店名・エリア・料理を検索
            </label>
            <SearchIcon size={19} aria-hidden="true" />
            <input
              id="home-query"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="店名・エリア・料理"
              type="search"
            />
            <button type="submit">
              探す
              <ArrowRight size={17} />
            </button>
          </form>
          <div className="quick-links">
            <span>条件から</span>
            <button
              onClick={() =>
                onNavigate("search", undefined, { privateRoom: "完全個室" })
              }
            >
              完全個室
            </button>
            <button
              onClick={() =>
                onNavigate("search", undefined, { budget: "20000" })
              }
            >
              20,000円以内
            </button>
            <button
              onClick={() => onNavigate("search", undefined, { meal: "lunch" })}
            >
              ランチ
            </button>
          </div>
        </div>
        <figure className="hero-figure">
          <img
            src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=85"
            alt="落ち着いたレストランのテーブルセッティングのイメージ"
            fetchPriority="high"
          />
        </figure>
      </section>
      {isSample && (
        <div className="page-width">
          <SampleNotice compact />
        </div>
      )}
      {presets.length > 0 && (
        <section className="page-width section-space preset-section">
          <div className="section-heading">
            <div>
              <h2>会食の目的から探す</h2>
              <p>目的に合わせた条件をまとめて適用します。</p>
            </div>
          </div>
          <div className="preset-row" role="list">
            {presets.map(({ preset, count }) => (
              <button
                key={preset.key}
                role="listitem"
                className="preset-card"
                onClick={() =>
                  onNavigate("search", undefined, { preset: preset.key })
                }
              >
                <strong>{preset.label}</strong>
                <span>{preset.description}</span>
                <small>
                  {preset.conditions.join("・")} ／ {count} 店
                </small>
              </button>
            ))}
          </div>
        </section>
      )}
      <section className="page-width section-space">
        <div className="section-heading">
          <div>
            <h2>集まりやすいエリアから探す</h2>
          </div>
          <button
            className="text-link"
            onClick={() => onNavigate("search", undefined, {})}
          >
            すべてのお店
            <ArrowRight size={16} />
          </button>
        </div>
        <div className="area-list">
          {[
            { name: "東京", sub: "銀座・六本木・恵比寿・新宿", q: "東京", count: 0 },
            {
              name: "名古屋",
              sub: nagoyaAreas || "名駅・伏見・栄・丸の内",
              q: "名古屋",
              count: nagoyaCount,
            },
            { name: "大阪", sub: "北堀江", q: "大阪", count: 0 },
          ].map((area) => (
            <button
              key={area.name}
              onClick={() => onNavigate("search", undefined, { query: area.q })}
            >
              <span>
                <strong>
                  {area.name}
                  {area.count > 0 && <em className="area-count">{area.count} 店</em>}
                </strong>
                <small>{area.sub}</small>
              </span>
              <ArrowRight size={20} />
            </button>
          ))}
        </div>
        {nagoyaAreaCounts.length > 0 && (
          <div className="area-chips" aria-label="名古屋のエリア別">
            {nagoyaAreaCounts.map(([area, count]) => (
              <button
                key={area}
                onClick={() => onNavigate("search", undefined, { area })}
              >
                {area}
                <small>{count} 店</small>
              </button>
            ))}
          </div>
        )}
      </section>
      <section className="page-width section-space selection-section">
        <div className="section-heading">
          <div>
            <h2>掲載店舗</h2>
            <p>気になるお店を保存して条件を見比べられます。</p>
          </div>
          <span className="quiet-label" role="status">
            {listing
              ? `${isSample ? "掲載サンプル" : "掲載店舗"} ${restaurants.length} 店`
              : "店舗を読み込み中…"}
          </span>
        </div>
        <div className="restaurant-grid">
          {restaurants.slice(0, 6).map((restaurant) => (
            <RestaurantCard
              key={restaurant.id}
              restaurant={restaurant}
              isSample={isSample}
              onClick={(id) => onNavigate("detail", id)}
            />
          ))}
        </div>
        <div className="section-action">
          <button
            className="outline-button"
            onClick={() => onNavigate("search", undefined, {})}
          >
            条件を指定して探す
            <ArrowRight size={16} />
          </button>
        </div>
      </section>
      <section className="planning-section">
        <div className="page-width planning-inner">
          <div>
            <h2>予約前に確認すること</h2>
            <button className="text-link" onClick={() => onNavigate("about")}>
              このサービスについて
              <ArrowRight size={16} />
            </button>
          </div>
          <ol>
            {[
              {
                title: "話す内容に合った席か",
                text: "予約時に個室の仕切りや音の通り方をお店に確認します。",
              },
              {
                title: "飲み物や各種料金を含めた総額",
                text: "コースの料金に加え、飲み物代・サービス料・個室料も事前に確認します。",
              },
              {
                title: "集合と帰りの交通手段",
                text: "無理なく行き帰りできるよう、駅からの道順・集合時間・帰りの交通手段を確認します。",
              },
            ].map((item) => (
              <li key={item.title}>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
