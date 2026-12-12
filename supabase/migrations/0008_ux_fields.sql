-- UI/UX改善（P5・P6）で使う追加項目。
-- restaurants: 駅徒歩・インボイス対応・向く/向かない場面・運営の一言
-- reviews: 利用目的・人数（利用文脈の必須項目化）
-- 適用前でも画面は壊れない実装になっている（取得・保存ともフォールバックあり）。
begin;

alter table public.restaurants
  add column if not exists station_walk_minutes integer,
  add column if not exists invoice_available boolean,
  add column if not exists suitable_scenes text,
  add column if not exists unsuitable_scenes text,
  add column if not exists operator_comment text;

comment on column public.restaurants.station_walk_minutes is '最寄り駅からの徒歩分数。未確認はnull。';
comment on column public.restaurants.invoice_available is '適格請求書（インボイス）対応領収書の発行可否。未確認はnull。';
comment on column public.restaurants.suitable_scenes is '向いている場面（運営記入）。';
comment on column public.restaurants.unsuitable_scenes is '向いていない場面・注意点（運営記入）。失敗回避情報のため無料表示。';
comment on column public.restaurants.operator_comment is '一覧カードに出す運営の一言。空欄なら初期情報の冒頭文を使う。';

alter table public.reviews
  add column if not exists occasion text,
  add column if not exists party_size integer;

comment on column public.reviews.occasion is '利用目的（初回商談・役員接待など）。口コミの利用文脈。';
comment on column public.reviews.party_size is '利用人数。口コミの利用文脈。';

-- 公開口コミビューに利用文脈を追加する（0004の定義に occasion / party_size を足したもの）
create or replace view public.published_reviews with (security_barrier = true) as
  select review.id, review.restaurant_id, review.author_initials, review.author_occupation,
         review.author_region, review.contribution_badge, review.visit_month,
         review.rating, review.service_quality, review.quietness, review.access_ease,
         review.confidentiality, review.ambiance, review.comment,
         review.private_room_detail, review.price_spent, review.would_recommend,
         review.occasion, review.party_size
  from public.reviews as review
  join public.restaurants as restaurant on restaurant.id = review.restaurant_id
  where review.status = 'published' and restaurant.status = 'published';

revoke all on public.published_reviews from public, anon, authenticated;
grant select on public.published_reviews to anon, authenticated;

commit;
