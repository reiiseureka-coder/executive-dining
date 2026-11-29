# Executive Dining 第2段階仕様書：店舗データのDB移行とスプレッドシート取込

作成：2026年11月29日。前提：第1段階（マイグレーション0001〜0005、検証済み・ブランチ保存済み）。

## 1. 目的
- 店舗データを、コード埋め込み（src/data/mockData.ts のサンプル6店）からデータベース参照へ切り替える
- 運営がスプレッドシート（CSV）で店舗データを用意し、検証付きで取り込める形にする
- 公開状態は変えない。本番Supabaseへは適用しない（検証はローカル検証用DBとモックで行う）

## 2. 範囲
- 店舗データの取得層を新設し、Home／Search／Detail の参照先を切り替える
- CSVテンプレートと取込スクリプトを作成する
- サンプル6店をCSV化し、取込と取得の動作確認に使う（実データとして扱わない）
- 口コミのDB移行は対象外（第3段階）。Detail の口コミ表示は現行のモックを維持する

## 3. Step 0（実装前の実地確認）
- src/data/mockData.ts、src/types/index.ts、src/lib/supabase.ts、Home／Search／Detail のデータ参照箇所を直接読む
- DB列と型の対応を確認する。特に以下は名称・意味の差異があり得るため、現物を確認してから対応を決め、判断を報告に残す
  - DBの reservation_required と reservation_status（第1段階で追加）の関係。画面表示の正は reservation_status とする想定
  - business_specs（jsonb、キー名は英語スネークケース）と型 BusinessSpecs（キャメルケース）の変換
  - avg_rating／review_count は当面DB列の値を表示する（自動集計は第3段階）
- テーブル列は現行で足りている見込み（capacity、private_room_capacity、parking_available、taxi_ease、dress_code は存在を確認済み）。不足が見つかった場合のみ、追加マイグレーション 0006 を作成する

## 4. データ取得層（src/lib/restaurants.ts を新設）
- Supabaseクライアント（src/lib/supabase.ts）が有効な場合、restaurants テーブルから取得する。RLSにより公開分のみ返る前提とし、加えて status = 'published' を明示する
- DB列から Restaurant 型への変換をこの層に閉じ込める。画面側は型だけを見る
- フォールバック：クライアントが null、または取得に失敗した場合は mockData のサンプルを表示する。サイトが空白にならないことを優先する
- 取得中はローディング表示、0件の場合は0件である旨の表示を出す。既存の画面構成は変えない
- 「掲載サンプル N店」の表記は、DBから取得できた場合は実件数の表示に切り替える。フォールバック時のみサンプル表記を維持する

## 5. スプレッドシート取込
### 5.1 CSVテンプレート（templates/restaurants_template.csv）
- 1行1店舗。ヘッダーはDB列名（英語）を正とし、日本語の対応表を README に付ける
- 必須列：name、genre、region、area、address、nearest_station、private_room_type、status
- 配列列（tags、payment_methods、recommended_for）は「|」区切りで1セルに書く形式とする
- business_specs は5列（spec_service_quality、spec_quietness、spec_access_ease、spec_confidentiality、spec_ambiance）に分けて受け、取込時に jsonb へ組み立てる
- 真偽列は true／false、数値列は半角数字。空欄は null として扱う

### 5.2 取込スクリプト（scripts/import-restaurants.mjs）
- Node の標準機能と @supabase/supabase-js のみで動くこと
- 接続情報は環境変数 SUPABASE_URL と SUPABASE_SERVICE_ROLE_KEY から読む。VITE_* は使わない。キーをコードやCSVに書かない
- 既定は dry-run（検証のみで書き込まない）。--apply を付けた場合のみ書き込む
- 検証内容：必須列の有無、region と private_room_type と status の許可値、数値列の形式、評価列の範囲（1〜5、スコアは0〜100）。エラーは行番号付きで全件報告し、1件でもエラーがあれば書き込まない
- 登録キーは name ＋ address の一致で既存店舗を判定し、あれば更新、なければ新規登録とする（冪等）
- status の既定値は draft とする。CSVで published と明記された行だけを公開状態で取り込む

## 6. サンプル6店のCSV化
- mockData の6店を templates/sample_restaurants.csv として書き出す。ファイル冒頭のコメントと README に「動作確認用のサンプルであり実データではない」と明記する
- このCSVで dry-run → 検証用DBへ取込 → 取得層経由の表示までを確認する

## 7. 検証項目
- 取込スクリプト：サンプルCSVの dry-run がエラーなく通ること。不正値を含むCSVで、行番号付きエラーが出て書き込まれないこと。再取込で重複登録されないこと
- 取得層：検証用DBに公開3店・下書き1店を入れた状態で、公開分だけが返ること。Supabase未設定時にフォールバック表示になること（単体テストで確認）
- 既存テスト、lint、ビルドが通ること
- 本番Supabaseへの適用、GitHubへのプッシュは行わない。完了報告には、変更ファイル、検証結果（成功・失敗・未実施）、未解決の判断事項を含める

## 8. 禁止事項
- 本番Supabaseへの適用、公開状態を変える変更
- サンプルデータを実データとして扱うこと、秘密鍵を VITE_* に置くこと
- 仕様にない判断を推測で進めること（判断事項は一覧に残す）
