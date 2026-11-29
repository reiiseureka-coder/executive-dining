# Executive Dining

React 19 / TypeScript / Vite 7 / Tailwind CSS 4 による会食店検索のプレビュー版です。

## 開発・検証

Node.js 22.18+（テストで TypeScript の型除去を利用）を使用します。

```sh
npm ci
npm run test
npm run lint
npm run build
npm run dev
```

## 現在利用できる機能

- 公開状態のDB掲載店舗を対象に、店名・英語名・住所・エリア・料理などを複数語で検索
- 個室・予算上限・営業時間に基づくランチ／ディナーの絞り込みと並び替え
- 検索条件と店舗詳細をハッシュURLに保持。再読み込み・ブラウザの戻る／進むに対応
- 候補のブラウザ内保存、保存した候補のみの表示
- 口コミ・掲載情報のブラウザ内下書き保存。外部への送信や公開はしません
- 設定済みの場合のみ既存のSupabase Googleログイン。未設定でも検索画面は利用可能

Supabase 未設定時や取得エラー時は、動作確認用のサンプル6店を表示します。口コミタブのサンプル口コミは対応するサンプル店舗に表示します。電話・予約への直接リンクは設置せず、公式情報を検索する導線にしています。

## 本番データ接続の前に必要な確認

1. 店舗情報の取得・掲載権限・正確性と写真の利用条件を確認し、モックとの区別を設計する。
2. 実際のSupabaseスキーマを確認する。店舗取得には基準 SQL と第1段階のマイグレーションが必要です。
3. 口コミの作者IDの検証、承認・編集・削除フロー、店舗掲載の権限を設計し、RLSを確認する。既存SQLのプロフィール公開範囲・ランク変更権限も見直す必要がある。この変更ではSQL／RLSを実行・変更していない。
4. 公開前に実際の利用規約・プライバシーポリシーと運営主体を用意する。存在しない規約への同意リンクは表示しない。
5. AIは現在準備中。プロバイダーキーを `VITE_*` 環境変数に入れるとブラウザに公開されるため、旧クライアント直接呼び出しは無効化した。再公開にはサーバー側の認証・レート制限・データ検証と費用管理が必要。既に公開済みのキーがある場合は管理者が利用状況を確認しローテーションする。

任意の店舗取得・認証設定は`VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`。秘密鍵・service-roleキーはフロントエンドへ渡さないでください。

## 保存について

候補と下書きはlocalStorageを利用し、このブラウザの同じオリジン内だけに保存されます。端末間・アカウント間の同期はありません。保存領域が使えないときはエラーを表示し、成功したと誤表示しません。共有端末では個人情報を入力しないでください。

GitHubのmain更新後に接続済みVercelが自動デプロイする想定です。設定や環境変数はこの更新では変更していません。

## 店舗 CSV の取込

[店舗 CSV テンプレート](templates/restaurants_template.csv) を表計算ソフトで開き、英語のヘッダーを維持して UTF-8 の CSV に書き出します。1行に1店舗を入力します。[サンプル CSV](templates/sample_restaurants.csv) の6店は動作確認用のサンプルであり実データではありません。公開3店、下書き3店を含みます。第1段階のマイグレーションを適用済みのローカル検証用DBだけで使用してください。

| CSV列 | 入力内容 |
| --- | --- |
| `name`、`name_en` | 店名、英語名 |
| `genre`、`region`、`area` | 料理ジャンル、地方、エリア |
| `address`、`nearest_station` | 住所、最寄り駅 |
| `private_room_type`、`private_room_detail`、`private_room_capacity` | 個室の種類、説明、人数・室数 |
| `course_type`、`price_range`、`avg_price_per_person` | コース、価格帯、1人あたりの予算目安（円） |
| `avg_rating`、`review_count`、`overall_business_score` | 平均評価、口コミ件数、会食スコア |
| `tags`、`recommended_for`、`payment_methods` | タグ、おすすめの用途、支払い方法 |
| `image_url`、`description` | 写真 URL、店舗説明 |
| `tel`、`open_hours`、`closed_days` | 電話番号、営業時間、定休日 |
| `capacity`、`parking_available`、`taxi_ease`、`dress_code` | 総席数、駐車場の有無、タクシーの捕まえやすさ、服装 |
| `reservation_status`、`reservation_url`、`smoking_policy` | 予約区分、予約 URL、喫煙区分 |
| `service_level`、`drink_all_inclusive`、`receipt_available` | 接客レベル、飲み放題の有無、領収書の発行可否 |
| `spec_service_quality`、`spec_quietness`、`spec_access_ease`、`spec_confidentiality`、`spec_ambiance` | 接客、静かさ、アクセス、機密性、雰囲気。取込時に `business_specs` のキーへ変換 |
| `status` | 掲載状態 |

- 必須ヘッダーは `name`、`genre`、`region`、`area`、`address`、`nearest_station`、`private_room_type`、`status` です。`status` の空欄は `draft` になります。ほかの必須列には値を入力してください。
- 地方は「関東」「関西」「東海」「九州」「北海道・東北」「中国・四国」、個室の種類は「完全個室」「半個室」「部屋個室」「なし」です。掲載状態は `draft`、`published`、`withdrawn` です。
- 予約区分は「可能」「不可能」「要予約」、喫煙区分は「喫煙可」「喫煙室あり」「禁煙」です。
- 配列列はセル内で `現金|クレジットカード` のように区切ります。真偽値は `true` または `false`、数値は半角で入力します。評価項目は1〜5、会食スコアは0〜100です。平均評価は小数点以下2桁まで入力できます。ほかの数値列は整数です。
- 任意列の空欄は `null` として保存します。評価の5列は、空欄を含め `business_specs` 内の値として保存します。CSVに含まれない列は更新対象にせず、新規登録時はDBの既定値に従います。

接続情報の設定前に dry-run を行います。検証エラーはCSVの行番号付きで出力され、エラーがある場合は終了コード1で終了します。

```sh
node scripts/import-restaurants.mjs templates/sample_restaurants.csv
```

ローカル検証時は、シェルに `SUPABASE_URL` と `SUPABASE_SERVICE_ROLE_KEY` を設定します。service-role キーは CSV、リポジトリ、`VITE_*` に入れないでください。検証済み CSV に `--apply` を指定すると書き込みます。

```sh
node scripts/import-restaurants.mjs templates/sample_restaurants.csv --apply
```

取込は `name` と `address` の完全一致で既存行を更新します。組み合わせが新しい店舗は追加します。新規行が公開扱いになるのは `published` を明記した場合です。既存行の掲載状態とCSVが一致しない場合は取込を中止します。取込中は同じ検証DBに対する別の取込や店舗編集を行わないでください。現行スキーマには `name + address` の一意制約がありません。

検証では同じ CSV を再度取り込み、ローカルDBの店舗件数が6件のままであることを確認します。続けてローカルDBのURLと anon キーをフロントエンドに設定し、ホームと検索に公開3店だけが出ること、下書き店舗の詳細を開けないことを確認します。公開3店・下書き1店で確認する場合は、サンプル CSV の公開3行と下書き1行を空の検証DBに取り込んでください。
