import FilterFields from "../components/FilterFields";
import { filterOptions } from "../lib/filters";
import { useState } from "react";
import { Search as SearchIcon } from "lucide-react";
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
  const [params, setParams] = useState<SearchParams>({});
  const query = params.query?.trim();
  const listing = useRestaurants();
  const restaurants = listing?.restaurants ?? [];
  const isSample = listing?.source === "sample";
  const { areas } = filterOptions(restaurants);
  const nagoya = restaurants.length > 0 && restaurants.every(r => r.address.includes("名古屋市"));
  const presets = presetCounts(restaurants);
  return (
    <>
      <section className="home-hero page-width">
        <div className="hero-copy">
          <h1>{nagoya ? "名古屋の接待・会食ガイド" : "会食のお店を探す"}</h1>
          <p className="hero-description">
            個室の定員と料金を比べて、候補を3店まで共有できます。料金や定員が未確認の店は要確認と表示します。
          </p>
          <form
            className="search-panel"
            onSubmit={(event) => {
              event.preventDefault();
              onNavigate("search", undefined, { ...params, query });
            }}
          >
            <FilterFields restaurants={restaurants} params={params} onChange={setParams} />
            <div className="hero-search">
            <label className="sr-only" htmlFor="home-query">
              店名・エリア・料理を検索
            </label>
            <SearchIcon size={19} aria-hidden="true" />
            <input
              id="home-query"
              value={params.query ?? ""}
              onChange={(event) => setParams({ ...params, query: event.target.value })}
              placeholder="店名・エリア・料理"
              type="search"
            />
            <button type="submit">
              探す
            </button>
            </div>
          </form>
        </div>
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
          <div className="preset-list">
            {presets.map(({ preset, count }) => (
              <button
                key={preset.key}
                className="preset-card"
                onClick={() =>
                  onNavigate("search", undefined, { preset: preset.key, query })
                }
              >
                <strong>{preset.label}</strong>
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
          </button>
        </div>
        <div className="area-chips" aria-label="エリア別">
            {areas.map(([area, count]) => (
              <button
                key={area}
                onClick={() => onNavigate("search", undefined, { area })}
              >
                {area}
                <small>{count} 店</small>
              </button>
            ))}
        </div>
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
          </button>
        </div>
      </section>
    </>
  );
}
