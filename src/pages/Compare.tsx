import { useState } from "react";
import { ArrowLeft, Check, Copy } from "lucide-react";
import type { Page, Restaurant } from "../types";
import type { SearchParams } from "../lib/search";
import { useRestaurants } from "../hooks/useRestaurants";
import { useSavedRestaurants } from "../hooks/useSavedRestaurants";
import { useSavedMemos } from "../hooks/useSavedMemos";
import { operatorOneLiner } from "../lib/display";
import { useScrollRestore } from "../hooks/useScrollRestore";

interface CompareProps {
  params: SearchParams;
  onChange: (params: SearchParams) => void;
  onNavigate: (page: Page, id?: string, params?: SearchParams) => void;
}

// 保存→2〜3店比較→URL共有（P9）。上司・秘書への提案にそのまま使える表にする。
export default function Compare({ params, onChange, onNavigate }: CompareProps) {
  const listing = useRestaurants();
  useScrollRestore(Boolean(listing));
  const restaurants = listing?.restaurants ?? [];
  const { savedIds } = useSavedRestaurants();
  const { memos, setMemo } = useSavedMemos();
  const [copied, setCopied] = useState(false);
  const selectedIds = (params.compare ?? "")
    .split(",")
    .filter((id) => restaurants.some((restaurant) => restaurant.id === id))
    .slice(0, 3);
  const selected = selectedIds
    .map((id) => restaurants.find((restaurant) => restaurant.id === id))
    .filter((restaurant): restaurant is Restaurant => Boolean(restaurant));
  const candidates = restaurants.filter(
    (restaurant) =>
      savedIds.includes(restaurant.id) || selectedIds.includes(restaurant.id),
  );
  const toggle = (id: string) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((entry) => entry !== id)
      : [...selectedIds, id].slice(0, 3);
    onChange({ compare: next.join(",") });
  };
  const rows: { label: string; value: (restaurant: Restaurant) => string }[] = [
    { label: "エリア・最寄り駅", value: (r) => `${r.area}／${r.nearestStation}${r.stationWalkMinutes != null ? ` 徒歩${r.stationWalkMinutes}分` : ""}` },
    { label: "料理", value: (r) => r.genre },
    {
      label: "個室",
      value: (r) =>
        `${r.privateRoomType}${r.privateRoomCapacity ? `（${r.privateRoomCapacity}）` : ""}`,
    },
    {
      label: "予算目安（1人）",
      value: (r) =>
        r.priceRange ||
        (r.avgPricePerPerson === null || r.avgPricePerPerson <= 0
          ? "料金は要確認"
          : `¥${r.avgPricePerPerson.toLocaleString()}`),
    },
    {
      label: "メンバー評価",
      value: (r) =>
        (r.memberReviewCount ?? 0) > 0 && r.memberRating != null
          ? `${r.memberRating.toFixed(1)}（口コミ ${r.memberReviewCount} 件）`
          : "口コミ 0 件",
    },
    {
      label: "静かさ（運営の目安）",
      value: (r) =>
        r.businessSpecs.quietness === null
          ? "未確認"
          : `${r.businessSpecs.quietness} / 5`,
    },
    {
      label: "会計",
      value: (r) =>
        [
          r.paymentMethods.length ? r.paymentMethods.join("・") : null,
          r.receiptAvailable === true ? "領収書対応可" : null,
          r.invoiceAvailable === true ? "インボイス対応" : null,
        ]
          .filter(Boolean)
          .join("／") || "未確認",
    },
    { label: "運営の一言", value: (r) => operatorOneLiner(r) || "—" },
    {
      label: "向いていない場面・注意点",
      value: (r) => r.unsuitableScenes || "—",
    },
    {
      label: "運営確認日",
      value: (r) => r.initialInfo?.sourceCheckedOn ?? "未掲載",
    },
  ];
  return (
    <div className="page-width compare-page">
      <div className="page-heading">
        <h1>候補を比べる</h1>
        <p>
          保存した候補から2〜3店を選んで、個室・予算・アクセスを並べて比べられます。このページのURLを共有すると、同じ比較表を相手も開けます。
        </p>
      </div>
      <button className="text-link" onClick={() => onNavigate("search", undefined, { saved: "1" })}>
        <ArrowLeft size={16} />
        保存した候補へ戻る
      </button>
      {listing && candidates.length === 0 && (
        <div className="empty-state">
          <h2>比較する候補がまだありません。</h2>
          <p>お店の保存ボタンで候補に追加してから、ここで比べられます。</p>
          <button className="primary-button" onClick={() => onNavigate("search", undefined, {})}>
            お店を探す
          </button>
        </div>
      )}
      {candidates.length > 0 && (
        <div className="compare-picker" aria-label="比較する店舗の選択">
          {candidates.map((restaurant) => {
            const active = selectedIds.includes(restaurant.id);
            return (
              <button
                key={restaurant.id}
                className={active ? "active" : ""}
                aria-pressed={active}
                disabled={!active && selectedIds.length >= 3}
                onClick={() => toggle(restaurant.id)}
              >
                {active && <Check size={14} />}
                {restaurant.name}
              </button>
            );
          })}
        </div>
      )}
      {selected.length > 0 && (
        <>
          <div className="compare-table-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">項目</th>
                  {selected.map((restaurant) => (
                    <th key={restaurant.id} scope="col">
                      <button
                        className="compare-name"
                        onClick={() => onNavigate("detail", restaurant.id, {
                          compare: selectedIds.join(","),
                          from: "compare",
                        })}
                      >
                        {restaurant.name}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {selected.map((restaurant) => (
                      <td key={restaurant.id}>{row.value(restaurant)}</td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th scope="row">メモ（このブラウザ内のみ）</th>
                  {selected.map((restaurant) => (
                    <td key={restaurant.id}>
                      <textarea
                        rows={2}
                        maxLength={200}
                        placeholder="例：部長との会食候補"
                        value={memos[restaurant.id] ?? ""}
                        onChange={(event) =>
                          setMemo(restaurant.id, event.target.value)
                        }
                        aria-label={`${restaurant.name}のメモ`}
                      />
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <button
            className="outline-button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                setCopied(true);
              } catch {
                setCopied(false);
              }
            }}
          >
            <Copy size={15} />
            {copied ? "URLをコピーしました" : "この比較表のURLをコピー"}
          </button>
        </>
      )}
    </div>
  );
}
