-- supabase_setup.sql 適用後の差分。
-- 目的: 店舗と口コミの公開状態を保持する。対象: restaurants、reviews。
-- ロールバック: 0005、0004 を戻した後、両テーブルから status 列を削除する。
-- 状態の履歴が必要な場合は、列を削除する前に退避する。
begin;

alter table public.restaurants
  add column if not exists status text not null default 'published'
    constraint restaurants_status_check check (status in ('draft', 'published', 'withdrawn'));

-- 列追加時の既存行は published、新規行の既定値は draft。
alter table public.restaurants alter column status set default 'draft';

alter table public.reviews
  add column if not exists status text not null default 'pending'
    constraint reviews_status_check check (status in ('pending', 'published', 'rejected'));

commit;
