-- supabase_setup.sql 適用後の差分。
-- 目的: 運営が作成した初期情報を分離し、公開口コミ件数から表示状態を導出する。
-- 対象: restaurant_initial_info、restaurants、reviews（published_reviews 経由）。
-- ロールバック: 必要に応じて初期情報を退避し、restaurant_initial_info を削除してから
-- restaurant_initial_info_visibility、更新日時関数、reviews の追加インデックスを削除する。
begin;

create index if not exists reviews_published_restaurant_idx
  on public.reviews (restaurant_id) where status = 'published';

create or replace view public.restaurant_initial_info_visibility with (security_invoker = true) as
  select restaurant.id as restaurant_id,
         count(review.id) as published_review_count,
         count(review.id) < 3 as is_visible
  from public.restaurants as restaurant
  left join public.published_reviews as review on review.restaurant_id = restaurant.id
  where restaurant.status = 'published'
  group by restaurant.id;
revoke all on public.restaurant_initial_info_visibility from public, anon, authenticated;
grant select on public.restaurant_initial_info_visibility to anon, authenticated;

create table if not exists public.restaurant_initial_info (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  summary text not null,
  source_service text not null,
  source_checked_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists restaurant_initial_info_restaurant_idx
  on public.restaurant_initial_info (restaurant_id);
comment on table public.restaurant_initial_info is
  '運営の要約と出典を保持する。表示状態は restaurant_initial_info_visibility.is_visible で導出する。';

create or replace function phase1_private.set_initial_info_updated_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function phase1_private.set_initial_info_updated_at() from public, anon, authenticated;
drop trigger if exists initial_info_set_updated_at on public.restaurant_initial_info;
create trigger initial_info_set_updated_at before update on public.restaurant_initial_info
  for each row execute function phase1_private.set_initial_info_updated_at();

alter table public.restaurant_initial_info enable row level security;
revoke all on public.restaurant_initial_info from public, anon, authenticated;
grant select on public.restaurant_initial_info to anon, authenticated;
grant insert, update, delete on public.restaurant_initial_info to authenticated;

drop policy if exists initial_info_select on public.restaurant_initial_info;
drop policy if exists initial_info_select_operator on public.restaurant_initial_info;
drop policy if exists initial_info_insert on public.restaurant_initial_info;
drop policy if exists initial_info_update on public.restaurant_initial_info;
drop policy if exists initial_info_delete on public.restaurant_initial_info;
create policy initial_info_select on public.restaurant_initial_info
  for select to anon, authenticated using (
    exists (
      select 1 from public.restaurant_initial_info_visibility as visibility
      where visibility.restaurant_id = restaurant_initial_info.restaurant_id and visibility.is_visible
    )
  );
-- 運営は非公開の初期情報も保守できる。
create policy initial_info_select_operator on public.restaurant_initial_info
  for select to authenticated using ((select phase1_private.is_operator()));
create policy initial_info_insert on public.restaurant_initial_info
  for insert to authenticated with check ((select phase1_private.is_operator()));
create policy initial_info_update on public.restaurant_initial_info
  for update to authenticated using ((select phase1_private.is_operator()))
  with check ((select phase1_private.is_operator()));
create policy initial_info_delete on public.restaurant_initial_info
  for delete to authenticated using ((select phase1_private.is_operator()));

commit;
