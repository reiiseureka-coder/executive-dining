import { useState } from "react";
import {
  Search as SearchIcon,
  SlidersHorizontal,
  X,
  Bookmark,
} from "lucide-react";
import type { Page } from "../types";
import { countWithout, filterWithUnknown, type SearchParams } from "../lib/search";
import { useScrollRestore } from "../hooks/useScrollRestore";
import { findPreset } from "../lib/presets";
import { useRestaurants } from "../hooks/useRestaurants";
import { useSavedRestaurants } from "../hooks/useSavedRestaurants";
import RestaurantCard from "../components/RestaurantCard";
import SampleNotice from "../components/SampleNotice";
interface SearchProps {
  params: SearchParams;
  onChange: (params: SearchParams) => void;
  onNavigate: (page: Page, id?: string, params?: SearchParams) => void;
}
export default function Search({ params, onChange, onNavigate }: SearchProps) {
  const [expanded, setExpanded] = useState(true);
  const { savedIds, storageWarning } = useSavedRestaurants();
  const listing = useRestaurants();
  useScrollRestore(Boolean(listing));
  const restaurants = listing?.restaurants ?? [];
  const isSample = listing?.source === "sample";
  const options = (key: "region" | "genre" | "privateRoomType") => [
    ...new Set(restaurants.map((restaurant) => restaurant[key])),
  ];
  const { confirmed: results, unknown } = filterWithUnknown(restaurants, params, savedIds);
  const update = (key: keyof SearchParams, value: string) =>
    onChange({
      ...params,
      [key]: value,
      ...(key === "region" ? { area: "" } : {}),
      ...(key === "budget" && value && !params.meal ? { meal: "dinner" } : {}),
    });
  const active = Object.entries(params).filter(
    ([key, value]) => value && !["sort", "from", "compare"].includes(key),
  );
  const areas = [
    ...new Set(
      restaurants
        .filter(
          (restaurant) => !params.region || restaurant.region === params.region,
        )
        .map((restaurant) => restaurant.area),
    ),
  ];
  const selects: {
    key: keyof SearchParams;
    label: string;
    values: { value: string; label: string }[];
  }[] = [
    {
      key: "region",
      label: "地方",
      values: options("region").map((value) => ({ value, label: value })),
    },
    {
      key: "area",
      label: "エリア",
      values: areas.map((value) => ({ value, label: value })),
    },
    {
      key: "genre",
      label: "料理",
      values: options("genre").map((value) => ({ value, label: value })),
    },
    {
      key: "privateRoom",
      label: "個室",
      values: options("privateRoomType").map((value) => ({
        value,
        label: value,
      })),
    },
    {
      key: "party",
      label: "人数",
      values: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20].map((n) => ({
        value: String(n),
        label: `${n}名`,
      })),
    },
    {
      key: "meal",
      label: "時間帯",
      values: [
        { value: "lunch", label: "ランチ" },
        { value: "dinner", label: "ディナー" },
      ],
    },
    {
      key: "budget",
      label: "1人あたりの予算",
      values: [
        { value: "15000", label: "15,000円以内" },
        { value: "20000", label: "20,000円以内" },
        { value: "30000", label: "30,000円以内" },
        { value: "40000", label: "40,000円以内" },
      ],
    },
  ];
  return (
    <div className="page-width search-page">
      <div className="page-heading">
        <h1>条件で会食のお店を探す</h1>
        <p>個室・予算・時間帯などで絞り込み、気になるお店を保存して詳細を確認できます。</p>
      </div>
      {isSample && <SampleNotice compact />}
      <section className="search-panel" aria-label="検索条件">
        <div className="search-toolbar">
          <label className="search-input">
            <SearchIcon size={18} />
            <span className="sr-only">キーワード</span>
            <input
              type="search"
              placeholder="店名・エリア・料理（複数語で検索）"
              value={params.query ?? ""}
              onChange={(event) => update("query", event.target.value)}
            />
          </label>
          <button
            className="filter-button"
            aria-expanded={expanded}
            aria-controls="search-filters"
            onClick={() => setExpanded(!expanded)}
          >
            <SlidersHorizontal size={17} />
            <span>条件</span>
            {active.length > 0 && <small>{active.length}</small>}
          </button>
        </div>
        {expanded && (
          <div className="filter-fields" id="search-filters">
            {selects.map(({ key, label, values }) => (
              <label key={key}>
                {label}
                <select
                  value={params[key] ?? ""}
                  onChange={(event) => update(key, event.target.value)}
                >
                  <option value="">指定なし</option>
                  {values.map(({ value, label: optionLabel }) => {
                    const counted = filterWithUnknown(
                      restaurants,
                      { ...params, [key]: value },
                      savedIds,
                    );
                    const count = counted.confirmed.length;
                    const unknownCount = counted.unknown.length;
                    return (
                      <option
                        value={value}
                        key={value}
                        disabled={count === 0 && unknownCount === 0}
                      >
                        {optionLabel}（{count}店
                        {unknownCount > 0 ? `・要確認${unknownCount}店` : ""}）
                      </option>
                    );
                  })}
                </select>
              </label>
            ))}
          </div>
        )}
        {expanded && (
          <button
            className="primary-button sheet-apply"
            onClick={() => setExpanded(false)}
          >
            {results.length + unknown.length} 店を表示
          </button>
        )}
        <div className="filter-bottom">
          <button
            className={`saved-filter ${params.saved === "1" ? "active" : ""}`}
            aria-pressed={params.saved === "1"}
            onClick={() => update("saved", params.saved === "1" ? "" : "1")}
          >
            <Bookmark size={16} />
            保存した候補<span>{savedIds.length}</span>
          </button>
          {savedIds.length >= 2 && (
            <button
              className="outline-button compare-entry"
              onClick={() =>
                onNavigate("compare", undefined, {
                  compare: savedIds.slice(0, 3).join(","),
                })
              }
            >
              保存した候補を比べる
            </button>
          )}
          {active.length > 0 && (
            <button className="text-link" onClick={() => onChange({})}>
              <X size={14} />
              条件をすべて解除
            </button>
          )}
        </div>
        {active.length > 0 && (
          <div className="active-filters">
            {active.map(([key, value]) => {
              const label =
                key === "preset"
                  ? `目的：${findPreset(value)?.label ?? value}（${findPreset(value)?.conditions.join("・") ?? ""}）`
                  : key === "query"
                  ? `キーワード：${value}`
                  : key === "saved"
                    ? "保存した候補"
                    : (selects
                        .find((select) => select.key === key)
                        ?.values.find((option) => option.value === value)
                        ?.label ?? value);
              return (
                <button
                  key={key}
                  onClick={() => update(key as keyof SearchParams, "")}
                  aria-label={`${label}の条件を解除`}
                >
                  {label}
                  <X size={12} />
                </button>
              );
            })}
          </div>
        )}
      </section>
      <details className="filter-explainer">
        <summary>判定方法について</summary>
        <p>
          予算は昼・夜ごとの最低額と必須の追加料金で判定し、平均単価や昼夜の区別がない価格帯では判定しません。料金や個室ごとの定員が未確認の店は「要確認」と表示します。人数は個室ごとの定員で判定し、集約された人数幅だけの店は要確認になります。時間帯は営業時間に基づきます。空席検索ではありません。候補はこのブラウザ内に保存されます。
        </p>
      </details>
      {storageWarning && (
        <p role="status" className="sample-notice">
          {storageWarning}
        </p>
      )}
      <div className="results-heading">
        <p role="status" aria-live="polite">
          {listing ? (
            <>
              条件に合う店 <strong>{results.length}</strong> 店
              {unknown.length > 0 && <span> ／ 要確認 {unknown.length} 店</span>}
              <span> / {isSample ? "掲載サンプル" : "掲載店舗"} {restaurants.length} 店</span>
            </>
          ) : "店舗を読み込み中…"}
        </p>
        <label>
          並び替え
          <select
            value={params.sort ?? ""}
            onChange={(event) => update("sort", event.target.value)}
          >
            <option value="">掲載順</option>
            <option value="recommended">おすすめ順</option>
            <option value="rating">メンバー評価が高い順</option>
            <option value="reviews">口コミが多い順</option>
            <option value="price_asc">料金が低い順（最低額＋必須料金）</option>
            <option value="price_desc">料金が高い順（最低額＋必須料金）</option>
            <option value="name">店名順</option>
          </select>
        </label>
      </div>
      {params.sort === "recommended" && (
        <p className="sort-note">
          おすすめ順は、個室の仕切り（完全個室・部屋個室・半個室の順）と運営確認日の新しさで並べています。広告費による掲載順位・評価の変更はありません。
        </p>
      )}
      {(params.sort === "price_asc" || params.sort === "price_desc") && (
        <p className="sort-note">
          料金順は、{params.meal === "lunch" ? "昼" : "夜"}の最低額と必須追加料金の合計で並べています。合計が確定しない店は末尾に置いています。
        </p>
      )}
      {listing && (results.length || unknown.length ? (
        <div className="restaurant-grid">
          {results.map((restaurant) => (
            <RestaurantCard
              key={restaurant.id}
              restaurant={restaurant}
              isSample={isSample}
              onClick={(id) => onNavigate("detail", id, params)}
            />
          ))}
          {unknown.map(({ restaurant, reasons }) => (
            <RestaurantCard
              key={restaurant.id}
              restaurant={restaurant}
              isSample={isSample}
              notice={`要確認：${reasons.join("・")}`}
              onClick={(id) => onNavigate("detail", id, params)}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <SearchIcon size={30} />
          <h2>
            {params.saved === "1" && savedIds.length === 0
              ? "候補はまだ保存されていません。"
              : restaurants.length === 0
                ? "掲載店舗は0件です。"
                : "条件に合うお店が見つかりませんでした。"}
          </h2>
          <p>
            {params.saved === "1" && savedIds.length === 0
              ? "お店の写真の右上にある保存ボタンで、候補に追加できます。"
              : restaurants.length > 0 && "キーワードや条件を少し広げてみてください。"}
          </p>
          {restaurants.length > 0 && active.length > 0 && (
            <div className="empty-suggestions">
              {active.map(([key]) => {
                const count = countWithout(
                  restaurants,
                  params,
                  key as keyof SearchParams,
                  savedIds,
                );
                if (!count) return null;
                const label =
                  key === "preset"
                    ? `目的「${findPreset(params.preset)?.label ?? ""}」`
                    : key === "query"
                      ? "キーワード"
                      : key === "saved"
                        ? "保存した候補"
                        : (selects.find((select) => select.key === key)?.label ?? key);
                return (
                  <button
                    key={key}
                    className="outline-button"
                    onClick={() => update(key as keyof SearchParams, "")}
                  >
                    {label}を外すと {count} 店
                  </button>
                );
              })}
            </div>
          )}
          <button className="primary-button" onClick={() => onChange({})}>
            すべてのお店を見る
          </button>
        </div>
      ))}
    </div>
  );
}
