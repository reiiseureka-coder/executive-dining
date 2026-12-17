-- 予算検索・人数検索の判定に使う構造化データ。
-- 実行順序: 0008 → 0009 → 0010 → 0011（0007は適用済み）。
-- 0010自体は0008・0009に依存しないが、番号順に実行すること。
-- 適用前でも画面は壊れない（取得・保存ともフォールバックあり）。
begin;

alter table public.restaurants
  add column if not exists meal_pricing jsonb,
  add column if not exists private_rooms jsonb;

comment on column public.restaurants.meal_pricing is
  '昼夜ごとの料金。{"lunch": {"minPerPerson": 最低額/人, "extraFees": [{"label","amount","per": person|room,"required"}], "extraFeesUnknown": 必須追加料金の金額不明, "drinksIncluded": 飲み物代込みか}, "dinner": 同上, "source": 出典, "checkedOn": 確認日}。未確認はnull。平均単価や昼夜の区別がない価格帯から推測して入れない。';
comment on column public.restaurants.private_rooms is
  '個室ごとの定員。[{"label": 個室の名称, "min": 最小人数, "max": 最大人数, "seatType": 席の種類}]。集約された人数幅だけでは入れない。未確認はnull。';

-- 軸別評価の一律3/5は未評価の初期値のため、未評価（null）に戻す。
-- 5軸すべて3の店だけが対象で、実際に評価した店（値にばらつきがある店）は変えない。
update public.restaurants
set business_specs = jsonb_build_object(
  'serviceQuality', null,
  'quietness', null,
  'accessEase', null,
  'confidentiality', null,
  'ambiance', null
)
where business_specs is not null
  and coalesce(business_specs ->> 'serviceQuality', business_specs ->> 'service_quality') = '3'
  and business_specs ->> 'quietness' = '3'
  and coalesce(business_specs ->> 'accessEase', business_specs ->> 'access_ease') = '3'
  and business_specs ->> 'confidentiality' = '3'
  and business_specs ->> 'ambiance' = '3';

commit;
