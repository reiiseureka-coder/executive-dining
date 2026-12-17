import { useState } from "react";
import { ArrowLeft, Check, Copy } from "lucide-react";
import type { Page, Restaurant } from "../types";
import type { SearchParams } from "../lib/search";
import { useRestaurants } from "../hooks/useRestaurants";
import { useSavedRestaurants } from "../hooks/useSavedRestaurants";
import { useSavedMemos } from "../hooks/useSavedMemos";
import { useScrollRestore } from "../hooks/useScrollRestore";
import { buildShareText } from "../lib/share";
import { capacityRanges } from "../lib/capacity";
import { feeText, mealText, officialLink, operatorOneLiner, periodLabel, periods, roomText } from "../lib/display";

interface CompareProps {
  params: SearchParams;
  onChange: (params: SearchParams) => void;
  onNavigate: (page: Page, id?: string, params?: SearchParams) => void;
}

// 保存→2〜3店比較→URL共有（P9）。上司・秘書への提案にそのまま使える表にする。
export default function Compare({ params, onChange, onNavigate }: CompareProps) {
  const listing = useRestaurants();
  const restaurants = listing?.restaurants ?? [];
  const { savedIds } = useSavedRestaurants();
  const { memos, setMemo } = useSavedMemos();
  useScrollRestore(Boolean(listing));
  const [notice, setNotice] = useState("");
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
    setNotice("");
    onChange({ compare: next.join(","), first: next.find(id => id === params.first) });
  };
  const first = selectedIds.find(id => id === params.first);
  const compare = selectedIds.join(",");
  const hasReviews = selected.some(r => r.memberReviewCount);
  const common: string[] = [];
  for (const key of ["privateRoomType", "area", "genre"] as const) {
    const value = selected[0]?.[key];
    if (value && selected.every(r => r[key] === value)) common.push(value);
  }
  if (!hasReviews) common.push("メンバー口コミはまだありません");
  if (selected.every(r => !capacityRanges(r).length)) common.push("定員要確認");
  for (const meal of periods) {
    if (selected.every(r => !(Number(r.mealPricing?.[meal]?.minPerPerson) > 0)))
      common.push(periodLabel(meal) + "の食事代要確認");
    if (selected.every(r => !r.mealPricing?.[meal] || r.mealPricing[meal].extraFeesUnknown))
      common.push(periodLabel(meal) + "の追加料金要確認");
  }
  const copy = async (intro: boolean) => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(intro ? buildShareText(selected, url, first) : url);
      setNotice(intro ? "紹介文をコピーしました" : "比較表のURLをコピーしました");
    } catch {
      setNotice("コピーできませんでした。ブラウザのクリップボード権限をご確認ください。");
    }
  };
  const rows: { label: string; value: (restaurant: Restaurant) => React.ReactNode }[] = [
    { label: "1人の食事代", value: r => periods.map(meal =>
      <p key={meal}>{periodLabel(meal)}：{mealText(r, meal)}</p>) },
    { label: "追加料金", value: r => periods.map(meal =>
      <p key={meal}>{periodLabel(meal)}：{feeText(r, meal)}</p>) },
    { label: "席の条件", value: roomText },
    { label: "注意点", value: r => r.unsuitableScenes || "未確認" },
    { label: "場所", value: r => [r.area, r.nearestStation,
      r.stationWalkMinutes != null && `徒歩${r.stationWalkMinutes}分`, r.address].filter(Boolean).join("／") },
    { label: "公式情報", value: r => {
      const {href, label} = officialLink(r);
      return <a className="underline" href={href} target="_blank" rel="noopener noreferrer">{label}</a>;
    }},
    { label: "料理", value: r => r.genre },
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
    { label: "最終確認日", value: r => r.initialInfo?.sourceCheckedOn || "未掲載" },
  ];
  if (hasReviews) rows.push({
    label: "メンバー評価",
    value: r => r.memberReviewCount
      ? `${r.memberRating?.toFixed(1) ?? ""}（口コミ ${r.memberReviewCount} 件）`
      : "口コミなし",
  });
  if (selected.some(operatorOneLiner))
    rows.push({ label: "運営の一言", value: r => operatorOneLiner(r) || "—" });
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
          <div className="compare-share">
            <button className="primary-button" onClick={() => copy(false)}>
              <Copy size={15} />比較表のURLをコピー
            </button>
            <button className="outline-button" onClick={() => copy(true)}>紹介文をコピー</button>
            <p role="status">{notice}</p>
            <p>個人メモはこの端末のブラウザ内だけに保存され、URLや紹介文には含まれません。</p>
          </div>
          {common.length > 0 && <p className="compare-common">共通条件：{common.join("／")}</p>}
          <div className="compare-table-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">項目</th>
                  {selected.map((restaurant) => (
                    <th key={restaurant.id} scope="col">
                      <button
                        className="compare-name"
                        onClick={() => onNavigate("detail", restaurant.id, { compare, from: "compare", first })}
                      >
                        {first === restaurant.id && "第一候補："}{restaurant.name}
                      </button>
                      <button className="text-link" aria-pressed={first === restaurant.id}
                        onClick={() => {
                          setNotice("");
                          onChange({ compare, first: first === restaurant.id ? undefined : restaurant.id });
                        }}>
                        {first === restaurant.id ? "第一候補を解除" : "第一候補にする"}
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
                  <th scope="row">個人メモ（この端末のブラウザ内のみ・URL共有対象外）</th>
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
        </>
      )}
    </div>
  );
}
