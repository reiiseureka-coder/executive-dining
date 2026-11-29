-- 管理画面用。既存店舗で更新履歴が不明な場合は updated_at を NULL のままにする。
begin;

create or replace function public.current_user_is_operator()
returns boolean
language sql stable security invoker set search_path = ''
as $$
  select phase1_private.is_operator();
$$;
revoke all on function public.current_user_is_operator() from public, anon, authenticated;
grant execute on function public.current_user_is_operator() to authenticated;

alter table public.restaurants add column if not exists updated_at timestamptz;
alter table public.restaurants alter column updated_at set default now();

create or replace function phase1_private.set_restaurant_updated_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function phase1_private.set_restaurant_updated_at() from public, anon, authenticated;

drop trigger if exists restaurants_set_updated_at on public.restaurants;
create trigger restaurants_set_updated_at before update on public.restaurants
  for each row execute function phase1_private.set_restaurant_updated_at();

commit;
