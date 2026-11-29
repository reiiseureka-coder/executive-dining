-- supabase_setup.sql 適用後の差分。
-- 目的: 公開・本人・運営の権限を設定し、ランクをサーバー管理にする。
-- 対象: restaurants、reviews、user_profiles、phase1_private.operators、rank_entitlements。
-- ロールバック: 0005 を戻し、current_user_rank、published_reviews、追加ポリシー、
-- is_operator、rank_entitlements、operators の順に削除する。
-- reviews.author の既定値と rank のコメントを解除し、保存した GRANT と旧 RLS を復元する。
begin;

create schema if not exists phase1_private;
revoke all on schema phase1_private from public, anon, authenticated;
grant usage on schema phase1_private to authenticated, service_role;

create table if not exists phase1_private.operators (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table phase1_private.operators enable row level security;
revoke all on phase1_private.operators from public, anon, authenticated;
grant select on phase1_private.operators to authenticated;
grant select, insert, update, delete on phase1_private.operators to service_role;

drop policy if exists operators_select_own on phase1_private.operators;
create policy operators_select_own on phase1_private.operators
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function phase1_private.is_operator()
returns boolean
language sql stable security invoker set search_path = ''
as $$
  select exists (
    select 1 from phase1_private.operators where user_id = (select auth.uid())
  );
$$;
revoke all on function phase1_private.is_operator() from public, anon, authenticated;
grant execute on function phase1_private.is_operator() to authenticated;

revoke all on public.restaurants, public.reviews, public.user_profiles from public, anon, authenticated;
grant select on public.restaurants to anon, authenticated;
grant insert, update on public.restaurants to authenticated;
grant select, delete on public.reviews to authenticated;
grant insert (restaurant_id, author_id, author_initials, author_occupation, author_region, rating,
  service_quality, quietness, access_ease, confidentiality, ambiance, comment,
  private_room_detail, price_spent, would_recommend, visit_month, status)
  on public.reviews to authenticated;
grant update (restaurant_id, author_initials, author_occupation, author_region, rating,
  service_quality, quietness, access_ease, confidentiality, ambiance, comment,
  private_room_detail, price_spent, would_recommend, visit_month, status)
  on public.reviews to authenticated;
grant select on public.user_profiles to authenticated;
grant insert (id, email, display_name, avatar_url) on public.user_profiles to authenticated;
grant update (email, display_name, avatar_url) on public.user_profiles to authenticated;
grant select, update (contribution_badge) on public.reviews to service_role;

-- 旧 author は運営・本人向けに保持する。新規公開表示には author_initials を使う。
alter table public.reviews alter column author set default '';

drop policy if exists restaurants_select on public.restaurants;
drop policy if exists restaurants_select_operator on public.restaurants;
drop policy if exists restaurants_insert on public.restaurants;
drop policy if exists restaurants_update on public.restaurants;
create policy restaurants_select on public.restaurants
  for select to anon, authenticated using (status = 'published');
create policy restaurants_select_operator on public.restaurants
  for select to authenticated using ((select phase1_private.is_operator()));
create policy restaurants_insert on public.restaurants
  for insert to authenticated with check ((select phase1_private.is_operator()));
create policy restaurants_update on public.restaurants
  for update to authenticated using ((select phase1_private.is_operator()))
  with check ((select phase1_private.is_operator()));

drop policy if exists profiles_select on public.user_profiles;
drop policy if exists profiles_insert on public.user_profiles;
drop policy if exists profiles_update on public.user_profiles;
create policy profiles_select on public.user_profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_insert on public.user_profiles
  for insert to authenticated with check (id = (select auth.uid()) and rank = 'ブロンズ');
create policy profiles_update on public.user_profiles
  for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists reviews_select on public.reviews;
drop policy if exists reviews_insert on public.reviews;
drop policy if exists reviews_update on public.reviews;
drop policy if exists reviews_delete on public.reviews;
create policy reviews_select on public.reviews
  for select to authenticated using (
    author_id = (select auth.uid()) or (select phase1_private.is_operator())
  );
create policy reviews_insert on public.reviews
  for insert to authenticated with check (author_id = (select auth.uid()) and status = 'pending');
create policy reviews_update on public.reviews
  for update to authenticated
  using ((author_id = (select auth.uid()) and status = 'pending') or (select phase1_private.is_operator()))
  with check ((author_id = (select auth.uid()) and status = 'pending') or (select phase1_private.is_operator()));
create policy reviews_delete on public.reviews
  for delete to authenticated
  using ((author_id = (select auth.uid()) and status = 'pending') or (select phase1_private.is_operator()));

-- 公開ビューの所有者権限で原表を読み、公開行と公開列を明示的に限定する。
-- 旧 author_role には職種以外の情報も含まれ得るため、専用の職種列を公開する。
create or replace view public.published_reviews with (security_barrier = true) as
  select review.id, review.restaurant_id, review.author_initials, review.author_occupation,
         review.author_region, review.contribution_badge, review.visit_month,
         review.rating, review.service_quality, review.quietness, review.access_ease,
         review.confidentiality, review.ambiance, review.comment,
         review.private_room_detail, review.price_spent, review.would_recommend
  from public.reviews as review
  join public.restaurants as restaurant on restaurant.id = review.restaurant_id
  where review.status = 'published' and restaurant.status = 'published';

revoke all on public.published_reviews from public, anon, authenticated;
grant select on public.published_reviews to anon, authenticated;

create table if not exists public.rank_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entitlement_type text not null check (entitlement_type in ('subscription', 'corporate_grant')),
  target_rank text not null check (target_rank in ('Premium', 'Executive')),
  starts_on date not null,
  ends_on date,
  is_active boolean not null,
  check (ends_on is null or ends_on >= starts_on)
);
create index if not exists rank_entitlements_user_id_idx on public.rank_entitlements (user_id);
alter table public.rank_entitlements enable row level security;
revoke all on public.rank_entitlements from public, anon, authenticated;
grant select on public.rank_entitlements to authenticated;
grant select, insert, update, delete on public.rank_entitlements to service_role;

drop policy if exists rank_entitlements_select_own on public.rank_entitlements;
create policy rank_entitlements_select_own on public.rank_entitlements
  for select to authenticated using (user_id = (select auth.uid()));

create or replace view public.current_user_rank with (security_invoker = true) as
  select viewer.user_id,
         case
           when bool_or(entitlement.target_rank = 'Executive') then 'Executive'
           when bool_or(entitlement.target_rank = 'Premium') then 'Premium'
           else 'Standard'
         end as rank
  from (select auth.uid() as user_id) as viewer
  left join public.rank_entitlements as entitlement
    on entitlement.user_id = viewer.user_id
   and entitlement.is_active
   and entitlement.starts_on <= current_date
   and (entitlement.ends_on is null or entitlement.ends_on >= current_date)
  where viewer.user_id is not null
  group by viewer.user_id;

revoke all on public.current_user_rank from public, anon, authenticated;
grant select on public.current_user_rank to authenticated;

comment on column public.user_profiles.rank is
  '旧表示専用。旧ランク対応表（第3段階で確定）: ブロンズ→未決定、シルバー→未決定、ゴールド→未決定、ルビー→未決定。新ランクは current_user_rank で導出。';

commit;
