-- 店舗の公式URLを、予約専用ページのURL（reservation_url）と分けて保持する。
begin;

alter table public.restaurants
  add column if not exists official_url text;

comment on column public.restaurants.official_url is
  '店舗または運営会社の公式ページURL。予約専用ページは reservation_url に保持する。';

commit;
