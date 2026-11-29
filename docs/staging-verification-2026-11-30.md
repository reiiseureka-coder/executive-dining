# 確認用Supabaseでの検証記録（2026-11-30）

## 対象
- プロジェクト: executive-dining-staging（ref: iwnybnjgykdeqqwghjgq、Northeast Asia / Tokyo、Free）
- 本番プロジェクトには一切触れていない

## 実施内容と結果
- supabase_setup.sql とマイグレーション0001〜0006を、SQL Editorから順に適用。全て成功（エラーなし）
- 構造確認: テーブル5件（restaurants、reviews、user_profiles、rank_entitlements、restaurant_initial_info）とビュー3件（published_reviews、current_user_rank、restaurant_initial_info_visibility）が揃った
- 匿名アクセスの確認: 公開ステータスの検証店舗のみ表示され、下書き店舗は表示されなかった（RLSが実環境でも機能）
- 初期情報の表示判定: 公開口コミ0件で表示（is_visible = true）、公開口コミ3件の投入後は非表示（is_visible = false）に切り替わった
- 検証用データ（検証レストラン2件、初期情報1件、検証口コミ3件）は確認用プロジェクト内に残置

## 未検証（接続キーが必要なため）
- CSV取込スクリプト（scripts/import-restaurants.mjs）の実接続での書き込み
- アプリ画面のDB経由表示
- 運営アカウントでログインした場合の権限まわり

## 次の判断
- 本番Supabaseへの適用可否（ユーザー判断）
