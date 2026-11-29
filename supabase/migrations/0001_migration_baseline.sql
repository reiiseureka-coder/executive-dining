-- supabase_setup.sql 適用後の差分。
-- 目的: 既存スキーマの前提を確認する。対象: restaurants、reviews、user_profiles。
-- ロールバック: スキーマ変更なし。履歴の扱いは使用するマイグレーション管理に従う。
do $$
begin
  if to_regclass('auth.users') is null
     or to_regclass('public.restaurants') is null
     or to_regclass('public.reviews') is null
     or to_regclass('public.user_profiles') is null then
    raise exception 'Apply supabase_setup.sql to a fresh Supabase database before 0001';
  end if;

  -- LIMIT 0 でデータを走査せず、後続の SQL が使う既存列を照合する。
  perform id, name, address, private_room_type, price_range, open_hours,
          payment_methods, reservation_required, avg_rating, review_count
    from public.restaurants limit 0;
  perform id, restaurant_id, author_id, author, author_role, rating, comment
    from public.reviews limit 0;
  perform id, email, display_name, avatar_url, rank, created_at
    from public.user_profiles limit 0;
end
$$;
