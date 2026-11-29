-- supabase_setup.sql 適用後の差分。
-- 目的: 店舗取込と公開口コミに必要な列を追加する。対象: restaurants、reviews。
-- ロールバック: 0005、0004 を戻した後、追加列のみ削除し、下記の列コメントを解除する。
begin;

alter table public.restaurants
  add column if not exists reservation_status text,
  add column if not exists reservation_url text,
  add column if not exists smoking_policy text,
  add column if not exists receipt_available boolean;

alter table public.reviews
  add column if not exists author_initials text,
  add column if not exists author_occupation text,
  add column if not exists author_region text,
  add column if not exists contribution_badge text,
  add column if not exists visit_month date
    constraint reviews_visit_month_check check (extract(day from visit_month) = 1);

comment on column public.restaurants.avg_rating is
  '旧手入力値。DB 直接参照は supabase_setup.sql の定義のみ。画面側の avgRating は src/types/index.ts、src/data/mockData.ts、src/pages/Admin.tsx に依存。第3段階で廃止を検討。';
comment on column public.restaurants.review_count is
  '旧手入力値。DB 直接参照は supabase_setup.sql の定義のみ。画面側の reviewCount は src/types/index.ts、src/data/mockData.ts、src/pages/Admin.tsx に依存。第3段階で廃止を検討。';

commit;
