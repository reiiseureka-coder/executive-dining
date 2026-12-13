begin;

alter table public.user_profiles
  add column initials text,
  add column occupation text,
  add column region text,
  add column is_founding_member boolean not null default false,
  add column free_period_ends_on date;

comment on column public.user_profiles.initials is '公開プロフィールに表示するイニシャル。';
comment on column public.user_profiles.occupation is '公開プロフィールに表示する職種。';
comment on column public.user_profiles.region is '公開プロフィールに表示する地域。';
comment on column public.user_profiles.is_founding_member is '運営が設定する初期メンバーの表示フラグ。';
comment on column public.user_profiles.free_period_ends_on is '運営が設定する有料プラン無償期間の終了日。';

grant insert (initials, occupation, region) on public.user_profiles to authenticated;
-- PostgREST の upsert は競合時に id も更新列に含めるため、値の変更をトリガーで禁止する。
grant update (id, initials, occupation, region) on public.user_profiles to authenticated;
-- 本人と運営は同じ authenticated ロールを使う。列権限を運営だけに付与できないため、
-- 運営項目の更新権限を付与し、トリガーで運営以外の値の変更を拒否する。
grant update (is_founding_member, free_period_ends_on) on public.user_profiles to authenticated;

create policy profiles_select_operator on public.user_profiles
  for select to authenticated using ((select phase1_private.is_operator()));
create policy profiles_update_operator on public.user_profiles
  for update to authenticated using ((select phase1_private.is_operator()))
  with check ((select phase1_private.is_operator()));

create function phase1_private.guard_member_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'プロフィールのIDは変更できません。' using errcode = '42501';
  end if;

  if (new.is_founding_member is distinct from old.is_founding_member
      or new.free_period_ends_on is distinct from old.free_period_ends_on)
      and not phase1_private.is_operator() then
    raise exception '初期メンバーと無償期間の設定は運営のみ変更できます。' using errcode = '42501';
  end if;

  if current_user = 'authenticated' and old.id is distinct from auth.uid()
      and (to_jsonb(new) - 'is_founding_member' - 'free_period_ends_on')
          is distinct from (to_jsonb(old) - 'is_founding_member' - 'free_period_ends_on') then
    raise exception '他のメンバーのプロフィール項目は変更できません。' using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function phase1_private.guard_member_profile_update() from public, anon, authenticated;
create trigger guard_member_profile_update
  before update on public.user_profiles
  for each row execute function phase1_private.guard_member_profile_update();

create view public.public_profiles with (security_barrier = true) as
  select id, initials, occupation, region, is_founding_member
  from public.user_profiles;

revoke all on public.public_profiles from public, anon, authenticated;
grant select on public.public_profiles to anon, authenticated;

-- 公開ビューは所有者権限で参照し、公開済み口コミと公開店舗に限定する。
create or replace view public.published_reviews with (security_barrier = true) as
  select review.id, review.restaurant_id, review.author_initials, review.author_occupation,
         review.author_region, review.contribution_badge, review.visit_month,
         review.rating, review.service_quality, review.quietness, review.access_ease,
         review.confidentiality, review.ambiance, review.comment,
         review.private_room_detail, review.price_spent, review.would_recommend,
         review.occasion, review.party_size,
         coalesce(profile.is_founding_member, false) as author_is_founding_member
  from public.reviews as review
  join public.restaurants as restaurant on restaurant.id = review.restaurant_id
  left join public.user_profiles as profile on profile.id = review.author_id
  where review.status = 'published' and restaurant.status = 'published';

comment on column public.published_reviews.author_is_founding_member is '投稿者が初期メンバーかどうか。';
revoke all on public.published_reviews from public, anon, authenticated;
grant select on public.published_reviews to anon, authenticated;

-- 0008 は列とビューのみを追加しており、0004 の INSERT 列権限には両列がない。
grant insert (occasion, party_size) on public.reviews to authenticated;

-- 既存の rejected 行も非表示として保持する。
alter table public.reviews
  drop constraint if exists reviews_status_check,
  add constraint reviews_status_check check (status in ('pending', 'published', 'hidden', 'rejected'));

commit;
