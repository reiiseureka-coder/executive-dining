# 構造化データ移行の記録（2026-12-17）

既存の文章データから確実に読み取れる料金と個室定員だけを、マイグレーション0011で移行する。推測による補完はしていない。抽出できなかった項目は未確認のまま残し、今後一次情報で確認して管理画面から入力する。

## 料亭 河文
- 個室: 未抽出
- 料金: 未抽出
- 根拠: 「個室7室。2名から20名まで。掘りごたつ・椅子席・座椅子席あり」
- メモ: 個室は7室全体の集約幅のみで室・タイプ別内訳がないため抽出せず。昼夜を区別した最低額・追加料金の記載がないためmealPricingも抽出せず。

## THE CONDER HOUSE
- 個室: 未抽出
- 料金: 未抽出
- 根拠: 「個室5室。2名から14名まで」「個室プランは8,800円から15,000円で、2時間制」
- メモ: 個室は5室全体の集約幅のみのため抽出せず。個室プラン価格に昼夜の区別がないため最低額に割り当てず、追加料金の記載もない。

## THE KAWABUN NAGOYA
- 個室: 未抽出
- 料金: {"lunch": {"minPerPerson": 3200, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": null, "source": "公式サイト（thekawabunnagoya.com）", "checkedOn": "2026-11-29"}
- 根拠: 「4名から12名まで（桐の間など）」「昼は3,200円からのコースがあり」
- メモ: 複数個室の集約幅で室別内訳がないため個室は抽出せず。ディナー個室は特別プラン限定で価格不明のためdinnerはnull。追加料金の記載がないためextraFeesUnknown=true。

## 賛否両論 名古屋
- 個室: 未抽出
- 料金: 未抽出
- 根拠: 「個室1室で最大12名まで」「おまかせコースのみ（9,500円と12,000円が中心）」
- メモ: 個室は最大人数のみで下限が不明なため抽出せず。コース価格に昼夜の区別がないため最低額に割り当てない。

## 雪月花 たなかさとる
- 個室: 未抽出
- 料金: 未抽出
- 根拠: 「最大8名までの個室あり」
- メモ: 最大人数のみで下限・タイプ別内訳が不明なため抽出せず。価格・追加料金の記載がない。

## 加賀屋 名古屋店
- 個室: 未抽出
- 料金: {"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（kagaya.co.jp）", "checkedOn": "2026-11-29"}
- 根拠: 「個室8室。4名から22名まで」「曜日や時間帯により個室料がかかる場合がある」
- メモ: 個室は8室全体の集約幅のみのため抽出せず。ミニ会席7,500円から・本格会席11,000円からは昼夜の区別がないため最低額に割り当てない。個室料は条件付きで金額・時間帯が確定しないためextraFeesUnknown=trueとして両時間帯に保持。

## 名古屋浅田
- 個室: 未抽出
- 料金: {"lunch": {"minPerPerson": 7000, "extraFees": [{"label": "個室料", "amount": 5500, "per": "room", "required": true}], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 17600, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "施設公式（towers.jp）・店舗公式（asadayaihei.co.jp）", "checkedOn": "2026-11-29"}
- 根拠: 「掘りごたつ最大12名、椅子席最大4名」「夕食は17,600円からで、昼は平日7,000円から」「昼の個室料（1室5,500円）と夜の席料が別途かかる」
- メモ: タイプ別は最大人数のみで、全体の下限2名を各タイプに割り当てられないため個室は抽出せず。昼の個室料5,500円/室は確定額として保持。夜の席料は金額不明のためextraFeesUnknown=true。昼も他料金の記載がないためunknown=true。

## 日本料理 京都 つる家
- 個室: [{"label": "テーブル個室", "min": 2, "max": 16, "seatType": "テーブル席"}, {"label": "座敷", "min": 6, "max": 24, "seatType": "座敷"}]
- 料金: {"lunch": null, "dinner": {"minPerPerson": 15000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "source": "ホテル公式（associa.com）", "checkedOn": "2026-11-29"}
- 根拠: 「テーブル個室11室（2名から16名）と座敷5室（6名から24名）。個室料なし」「夕食は15,000円から」
- メモ: 昼の最低額の記載がないためlunchはnull。個室料なしと明記があるためdinnerはextraFees=[]、extraFeesUnknown=false。テーブル個室は部屋を連結できる旨の記載があるが連結後の別範囲は明記されていない。

## エスカイヤクラブ 名古屋店
- 個室: 未抽出
- 料金: {"lunch": null, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（esquire-club.co.jp）", "checkedOn": "2026-11-29"}
- 根拠: 「個室は4名から10名まで」「ビジターフィー（1,320円）とサービス料10％がかかる」「営業は17時からで昼食には使えない」
- メモ: 個室の室数・タイプ別内訳がなく集約幅の可能性があるため抽出せず。夜のみのためdinnerのみ保持。ビジターフィーは利用条件付き、サービス料は％表示のためextraFeesUnknown=true。最低額の記載はない。

## 和食 竜むら
- 個室: 未抽出
- 料金: 未抽出
- 根拠: 「個室があり、少人数から24名までの宴会に対応する」
- メモ: 下限が数値でなくタイプ別内訳もないため抽出せず。価格・追加料金の記載がない。

## 飛騨牛一頭家 馬喰一代 名古屋WEST
- 個室: [{"label": "完全個室", "min": 2, "max": 4}, {"label": "完全個室", "min": 4, "max": 6}, {"label": "連結個室", "min": 2, "max": 16}]
- 料金: {"lunch": null, "dinner": {"minPerPerson": null, "extraFees": [{"label": "席料", "amount": 440, "per": "person", "required": true}], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（bakuroichidai.jp）", "checkedOn": "2026-12-01"}
- 根拠: 「完全個室は2〜4名、4〜6名のタイプのほか、連結で2〜16名まで対応」「ディナーは席料440円（税込）がかかり」
- メモ: 掘りごたつ個室がどのタイプか不明なためseatTypeは付けない。昼の最低額・料金区分の記載がないためlunchはnull。個室料の公式表記がないため、確定した席料を保持しつつextraFeesUnknown=true。

## 名駅 なだ万茶寮
- 個室: [{"label": "洋個室", "min": 2, "max": 6}, {"label": "洋個室", "min": 4, "max": 10}, {"label": "洋個室", "min": 12, "max": 30}]
- 料金: {"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（nadaman.co.jp）・施設公式（towers.jp）", "checkedOn": "2026-12-01"}
- 根拠: 「洋個室3タイプ（2〜6名、4〜10名、12〜30名）」「個室料は1人550円（税込）、5名以下は1部屋3,300円（税込）で、表示価格にはサービス料が含まれる」
- メモ: 昼夜を区別した最低額の記載がない（price_rangeのみ）。個室料は人数条件で変わるため単一額に確定できずextraFeesUnknown=trueとして両時間帯に保持。

## まるや本店 名駅3丁目店
- 個室: [{"label": "テーブル個室", "min": 4, "max": 6, "seatType": "テーブル席"}]
- 料金: 未抽出
- 根拠: 「テーブル個室1室のみ（4〜6名）。個室料の公式表記なし」
- メモ: 価格はひつまぶし3,350〜7,650円の価格帯で昼夜コースの最低額ではないためmealPricingは抽出せず。個室料は公式表記なし。

## 名駅 鮨 Sublime
- 個室: [{"label": "完全個室", "min": 2, "max": 6}]
- 料金: {"lunch": {"minPerPerson": 5500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（sublime-g.com）", "checkedOn": "2026-12-01"}
- 根拠: 「完全個室1室（2〜6名）」「コースはランチ5,500円から最上位25,000円まで」「サービス料10％が別途かかる」
- メモ: ディナーの最低額は明記されていないためdinnerのminPerPersonはnullとし、サービス料10％をextraFeesUnknown=trueで保持。個室料の明記もない。

## 名駅 鉄板焼 牛吟
- 個室: 未抽出
- 料金: {"lunch": {"minPerPerson": 5500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "楽天ぐるなび店舗ページ・一休.comレストラン", "checkedOn": "2026-12-01"}
- 根拠: 「個室料と1室の人数は媒体に明記なし」「コースはランチ5,500円から15,000円までで、価格にサービス料10％が別途加わる場合がある」
- メモ: 1室の人数が明記されていないため個室は抽出せず。ディナーの最低額は不明。サービス料は％表示かつ条件付きのためextraFeesUnknown=true。

## 日本料理 呉竹
- 個室: [{"label": "個室", "min": 2, "max": 6}, {"label": "個室", "min": 7, "max": 12}, {"label": "ホール貸切", "min": 12, "max": 20}, {"label": "鉄板焼カウンター個室（昇龍）", "min": 2, "max": 5}]
- 料金: {"lunch": {"minPerPerson": 8000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 15000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（nagoyakankohotel.co.jp）", "checkedOn": "2026-12-01"}
- 根拠: 「個室は2〜6名と7〜12名の区分。室料は3,000円（2〜6名）／6,000円（7〜12名）。ホール貸切は12〜20名で室料10,000円。鉄板焼カウンター個室（昇龍）2〜5名・室料5,000円」「昼会席8,000円から、夜会席15,000円から」
- メモ: 室料はタイプ別に3,000円／6,000円／貸切10,000円／昇龍5,000円と異なるため単一額に確定できずextraFeesUnknown=true。

## 日本料理「源氏」会席コーナー
- 個室: [{"label": "テーブル個室", "min": 6, "max": 10, "seatType": "テーブル席"}, {"label": "お座敷", "min": 6, "max": 6, "seatType": "座敷"}]
- 料金: {"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（nagoya.hiltonjapan.co.jp）", "checkedOn": "2026-12-01"}
- 根拠: 「個室はテーブル6〜10名、お座敷各6名、掘りごたつ各4名など最大12名まで。個室利用は大人6名から」「個室料はお座敷・掘りごたつ1室5,500円、テーブル1室10,000円。1人15,000円以上の利用で個室料無料」
- メモ: 掘りごたつ各4名は「個室利用は大人6名から」と整合しないため抽出せず。最大12名の内訳も不明。個室プラン会席15,000円からは昼夜の区別がないため最低額に割り当てない。個室料はタイプ別かつ利用額条件で無料になるためextraFeesUnknown=true。

## 鮨 はなやま
- 個室: [{"label": "テーブル個室", "min": 2, "max": 4, "seatType": "テーブル席"}, {"label": "掘りごたつ個室", "min": 2, "max": 6, "seatType": "掘りごたつ"}]
- 料金: 未抽出
- 根拠: 「テーブル個室1室（2〜4名）、掘りごたつ個室2室（各2〜6名）。掘りごたつ2室をつなげて最大14名まで」
- メモ: 連結は最大14名のみで下限が明記されていないため含めない。個室おまかせ11,000円等に昼夜の区別がないため最低額に割り当てず、追加料金の記載もないためmealPricingはnull。

## 中国料理「王朝」
- 個室: [{"label": "唐・漢", "min": 8, "max": 8}, {"label": "宋", "min": 9, "max": 9}, {"label": "明", "min": 15, "max": 15}, {"label": "明宋（組み合わせ）", "min": 24, "max": 24}]
- 料金: {"lunch": {"minPerPerson": 8000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 12000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（nagoya.hiltonjapan.co.jp）", "checkedOn": "2026-12-01"}
- 根拠: 「8名の唐・漢、9名の宋、15名の明、組み合わせで24名の明宋」「個室料は1室10,000円だが、大人6名以上の個室利用では不要」「ランチコース8,000円、ディナーコース12,000円と25,000円が目安」
- メモ: 半個室1室（14名）がどの名称に対応するか不明なため含めない。個室料は人数条件で不要になるためextraFeesUnknown=true。コース価格は「目安」表記。

## レストラン ラ・フロレゾン・ドゥ・タケウチ
- 個室: [{"label": "半個室", "min": 6, "max": 8}]
- 料金: {"lunch": {"minPerPerson": 13000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 18000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（lafloraison-t.jp）", "checkedOn": "2026-12-01"}
- 根拠: 「半個室1室（6〜8名）」「個室限定特別コース（ランチ13,000円から／ディナー18,000円から）。個室料なし」
- メモ: 個室料はなしと明記があるが、initial_infoのnoteに「別途サービス料10％の注記あり」とあるためextraFeesUnknown=true。

## スギモト本店
- 個室: 未抽出
- 料金: {"lunch": null, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（oniku-sugimoto.com）・店舗公式予約サイト（sukiyaki3251.owst.jp）", "checkedOn": "2026-12-01"}
- 根拠: 「完全個室として2名用から8名用まで複数タイプ」「ディナーはサービス料10％が別途かかる」
- メモ: タイプ別の内訳（各定員）が不明なため個室は抽出せず。コース12,000円からに昼夜の区別がないため最低額に割り当てない。サービス料10％をdinner側にextraFeesUnknown=trueで保持し、lunchはnull。

## 南国酒家 名古屋店
- 個室: 未抽出
- 料金: {"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 8500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（nangokusyuka.co.jp）・ホテル公式（tokyuhotels.co.jp）", "checkedOn": "2026-12-01"}
- 根拠: 「大小の個室とVIPルーム」「ランチとディナーで室料が異なる」「ディナーコースは8,500円から20,000円まで」
- メモ: 個室のタイプ別定員が不明（〜30名は個室感覚ダイニング）のため抽出せず。室料は昼夜で異なるとあるが金額不明のため両時間帯ともextraFeesUnknown=true。昼の最低額は不明。

## 鰻う おか冨士
- 個室: [{"label": "掘りごたつ特別室（VIP席）", "min": 3, "max": 6, "seatType": "掘りごたつ"}]
- 料金: {"lunch": {"minPerPerson": null, "extraFees": [{"label": "個室料", "amount": 1000, "per": "room", "required": true}], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 8800, "extraFees": [{"label": "個室料", "amount": 1000, "per": "room", "required": true}], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（unagi-okafuji.com）・系列公式（sumiyaki-unafuji.com）", "checkedOn": "2026-12-01"}
- 根拠: 「6名までの掘りごたつ特別室（VIP席）あり。個室は3名から、個室料は1室1,000円」「夜の会席コース（8,800円／11,000円）」
- メモ: 「6名まで」と利用条件「3名から」を組み合わせて3〜6名とした。他の完全個室・半個室の定員は不明なため含めない。昼の最低額は不明だが個室料が確定しているためlunchも保持。サービス料等の記載がないためextraFeesUnknown=true。

## 叙々苑 名古屋栄店
- 個室: 未抽出
- 料金: {"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（jojoen.co.jp）", "checkedOn": "2026-12-01"}
- 根拠: 「テーブル個室4室18席と和風特別個室4室28席。和風特別個室は別途使用料5％、サービス料5％が加算」
- メモ: 席数は複数室の合計で1室の定員が不明なため個室は抽出せず。会席コース15,000〜25,000円に昼夜の区別がないため最低額に割り当てない。使用料・サービス料は％表示のためextraFeesUnknown=true。

## おたる政寿司 栄店
- 個室: [{"label": "個室", "min": 4, "max": 8}]
- 料金: {"lunch": {"minPerPerson": 4400, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（masazushi.co.jp）", "checkedOn": "2026-12-01"}
- 根拠: 「個室1室（4〜8名）」「ランチは税込4,400円からのコースもある」「個室料込みの完全個室確約プランあり」
- メモ: おまかせ14,300円からに昼夜の区別が明記されていないためdinnerの最低額にはしない。個室料込みプランがある一方で通常の個室料額が不明なためextraFeesUnknown=true。

## 料亭 長坂
- 個室: 未抽出
- 料金: {"lunch": {"minPerPerson": 4800, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "dinner": {"minPerPerson": 5800, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "source": "食べログ店舗提供情報（tabelog.com）・Retty（retty.me）", "checkedOn": "2026-12-01"}
- 根拠: 「昼は大人4名から、夜は大人3名から」「昼は4,800円の一律コース、夜は5,800円から9,800円までの3種のおまかせコース」「個室料やサービス料はかからない」
- メモ: 個室の上限・室別定員が不明なため個室は抽出せず。個室料・サービス料なしと明記があるためextraFees=[]、extraFeesUnknown=false。

## 御料理 こう太
- 個室: [{"label": "4名掛け個室", "min": 4, "max": 4}, {"label": "8名掛け個室", "min": 8, "max": 8}]
- 料金: {"lunch": {"minPerPerson": 5500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 11000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（oryori-kouta.com）", "checkedOn": "2026-12-01"}
- 根拠: 「個室2室（4名掛け×1室、8名掛け×1室）」「昼5,500円と7,500円、夜11,000円、13,200円、15,000円」
- メモ: 定員が1つの数で確定するタイプとしてmin=maxとした。追加料金の記載がないためextraFeesUnknown=true。

## 昇家 池下向陽荘
- 個室: 未抽出
- 料金: {"lunch": null, "dinner": {"minPerPerson": 9000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": true}, "source": "公式サイト（shoya.com）", "checkedOn": "2026-12-01"}
- 根拠: 「1階「はなれ」（テーブル席8名）と2階の掘りごたつ個室（8名）」「個室は各8名までのため」「コースは飲み放題付きで9,000円、11,000円、14,300円」「営業は夜のみ」
- メモ: 個室は「各8名まで」と最大人数の表記で下限が確定しないため抽出せず。夜のみ営業のためdinnerに最低額を入れ、飲み放題付きと明記があるためdrinksIncluded=true。追加料金の記載がないためextraFeesUnknown=true。

## うなぎ 和食 しら河 今池ガスビル店
- 個室: [{"label": "掘りごたつ個室", "min": 4, "max": 12, "seatType": "掘りごたつ"}]
- 料金: 未抽出
- 根拠: 「テーブル個室5室（2名から）と掘りごたつ個室1室（4〜12名）」
- メモ: テーブル個室は下限のみで上限不明のため含めず、範囲が確定する掘りごたつ個室のみ抽出。会席5,500円・8,000円に昼夜の区別がないため最低額に割り当てず、追加料金の記載もない。

## RESTAURANT VITRA NAGOYA
- 個室: [{"label": "テーブル個室", "min": 2, "max": 12, "seatType": "テーブル席"}]
- 料金: {"lunch": null, "dinner": {"minPerPerson": 9900, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（nagoya.vitra.jp）・一休.comレストラン", "checkedOn": "2026-12-01"}
- 根拠: 「テーブル個室1室（2〜12名、媒体情報）。個室料あり（媒体により11,000〜12,430円）」「営業はディナーのみ」「コースは9,900円から19,800円までの4種で、別途サービス料13％が加算される」
- メモ: 個室料は媒体により金額が異なり確定しないうえサービス料13％もあるためextraFeesUnknown=true。

## 中国料理 梨杏
- 個室: 未抽出
- 料金: {"lunch": {"minPerPerson": 6000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "dinner": {"minPerPerson": 10000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "source": "公式サイト（associa.com）", "checkedOn": "2026-12-06"}
- 根拠: 「個室10室（5〜30名）。個室料は不要だが最低利用額の条件があり、ランチは1名6,000円〜、ディナーは平日1名10,000円〜・土日祝15,000円〜のコース利用が必要」
- メモ: 個室は10室全体の集約幅のみで、「16名まで入る個室」も下限不明のため抽出せず。最低額は個室利用の最低利用額（1名あたり）。ディナーは土日祝15,000円以上と条件が変わる（最低額は平日の10,000円）。個室料不要と明記があるためextraFees=[]、extraFeesUnknown=false。フリードリンク付きプランは別プランのためdrinksIncludedはnull。

## 鉄板焼 那古亭
- 個室: 未抽出
- 料金: {"lunch": {"minPerPerson": 16000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "dinner": {"minPerPerson": 28000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "source": "公式サイト（associa.com）", "checkedOn": "2026-12-06"}
- 根拠: 「個室は1室のみ（5〜10名。公式FAQでは6〜10名と表記が揺れる）。個室料は不要だが最低利用額の条件があり、ランチ1名16,000円〜／ディナー1名28,000円〜」
- メモ: 個室定員は5〜10名と6〜10名で表記が揺れ下限が確定しないため抽出せず。最低額は個室利用の最低利用額（1名あたり）。個室料不要と明記があるためextraFees=[]、extraFeesUnknown=false。

## フランス料理 ミクニ ナゴヤ
- 個室: 未抽出
- 料金: {"lunch": {"minPerPerson": 12500, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "dinner": {"minPerPerson": 22000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "source": "公式サイト（associa.com）", "checkedOn": "2026-12-06"}
- 根拠: 「個室は1室のみ（5〜12名。公式FAQでは6〜12名と表記が揺れる）。個室料は不要だが最低利用額の条件があり、ランチ1名12,500円以上、ディナーは1名22,000円以上」
- メモ: 個室定員は5〜12名と6〜12名で表記が揺れ下限が確定しないため抽出せず。最低額は個室利用の最低利用額（1名あたり）。個室料不要と明記があるためextraFees=[]、extraFeesUnknown=false。

## 麗穂
- 個室: 未抽出
- 料金: 未抽出
- 根拠: 「各個室の定員や室料、コース価格は公式ページで確認できておらず」
- メモ: 個室7室あるが定員・室料・コース価格とも未確認のため抽出せず。

## 人形町今半 名古屋ミッドランドスクエア店
- 個室: [{"label": "楓の間", "min": 2, "max": 4}, {"label": "梅の間・檜の間", "min": 4, "max": 6}, {"label": "松の間", "min": 6, "max": 8}, {"label": "萩の間", "min": 2, "max": 2, "seatType": "掘りごたつ"}, {"label": "桐の間（貸切）", "min": 14, "max": 20}]
- 料金: {"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（人形町今半）・施設公式（ミッドランドスクエア）", "checkedOn": "2026-12-06"}
- 根拠: 「楓の間2〜4名、竹の間〜4名、梅の間・檜の間4〜6名、松の間6〜8名、萩の間は掘りごたつ2名。桐の間は貸切14〜20名」「窓付き個室と桐の間の貸切は個室料が別途必要。サービス料12％」
- メモ: 竹の間は上限のみで下限不明のため含めない。施設公式の予算目安（昼8,000円、夜17,000円）は平均的な目安で最低額ではないため使わない。個室料は対象室が限られ金額不明、サービス料12％もあるためextraFeesUnknown=true。

## 李昇 本館
- 個室: [{"label": "VIP個室", "min": 2, "max": 2, "seatType": "掘りごたつ"}, {"label": "VIP個室", "min": 8, "max": 8, "seatType": "テーブル席"}, {"label": "VIP個室", "min": 6, "max": 6, "seatType": "円形テーブル"}, {"label": "ソファー個室", "min": 4, "max": 4, "seatType": "ソファー席"}, {"label": "ソファー個室", "min": 5, "max": 5, "seatType": "ソファー席"}, {"label": "ソファー個室", "min": 6, "max": 6, "seatType": "ソファー席"}, {"label": "掘りごたつ個室", "min": 6, "max": 6, "seatType": "掘りごたつ"}, {"label": "掘りごたつ個室", "min": 9, "max": 9, "seatType": "掘りごたつ"}, {"label": "掘りごたつ個室", "min": 10, "max": 10, "seatType": "掘りごたつ"}]
- 料金: {"lunch": null, "dinner": {"minPerPerson": 11000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": true}, "source": "公式サイト（shoya.com）", "checkedOn": "2026-12-06"}
- 根拠: 「VIP個室（掘りごたつ2名、テーブル8名、円形テーブル6名、各1室。VIP室料1人1,000円）。2階にソファー個室（4名×2室、5名×2室、6名×6室）、3階に掘りごたつ個室（6名×2室、9名×2室、10名×4室）」「飲み放題付きの宴コースは11,000円から17,050円まで」
- メモ: 定員が1つの数で確定するタイプとしてmin=maxとした。夜のみ営業のためdinnerに最低額を入れ、飲み放題付きと明記があるためdrinksIncluded=true。室料1人1,000円はVIP個室のみの条件付き料金のためextraFeesUnknown=true。

## 本格会席 川越
- 個室: 未抽出
- 料金: {"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（kawagoe-nagoya.com）", "checkedOn": "2026-12-06"}
- 根拠: 「個室あり（室数・定員は公式ページで未確認）」「個室利用時はサービス料10％」
- メモ: 個室の室数・定員が未確認のため抽出せず。コース価格も未確認。サービス料10％をextraFeesUnknown=trueで保持（昼席も予約により利用可のため両時間帯に保持）。

## お料理 もりかみ
- 個室: 未抽出
- 料金: {"lunch": null, "dinner": {"minPerPerson": 14300, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（oryouri-morikami.com）", "checkedOn": "2026-12-06"}
- 根拠: 「個室は4名席と6名席の2室で、連結すると最大10名まで対応する。部屋の指定は3名から可能で、2名で使う場合は部屋代5,000円が別途かかる」「おまかせコースは14,300円と18,700円」
- メモ: 2名利用がどちらの部屋か、連結時の下限が確定しないため個室タイプは抽出せず（定員4名席・6名席、連結最大10名）。夜のみ営業のためdinnerに最低額を入れた。部屋代5,000円は2名利用時の条件付き料金のためextraFeesUnknown=true。

## 天麩羅懐石 凛
- 個室: [{"label": "個室（4名用）", "min": 4, "max": 4}, {"label": "個室（6名用）", "min": 6, "max": 6}, {"label": "個室（8名用）", "min": 8, "max": 8}, {"label": "個室（10名用）", "min": 10, "max": 10}, {"label": "個室（12名用）", "min": 12, "max": 12}]
- 料金: 未抽出
- 根拠: 「全席個室（4名用、6名用はパーティション仕切り、8名用、10名用、12名用）」「コースは極15,000円、至高18,000円、雅20,000円の3段階」
- メモ: 定員が1つの数で確定するタイプとしてmin=maxとした（6名用はパーティション仕切り）。土日祝はランチ営業もあるがコース価格に昼夜の区別がないため最低額に割り当てず、追加料金の記載もないためmealPricingはnull。

## 神楽家
- 個室: [{"label": "蔵を改装した掘りごたつ個室", "min": 6, "max": 10, "seatType": "掘りごたつ"}]
- 料金: {"lunch": null, "dinner": {"minPerPerson": 12100, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（kaguraya-nagoya.com）", "checkedOn": "2026-12-06"}
- 根拠: 「テーブル個室（2名〜）、蔵を改装した掘りごたつ個室（6〜10名）、日本庭園を臨む個室（最大40名）」「夜会席は12,100円から」
- メモ: テーブル個室は上限不明、日本庭園を臨む個室は下限不明のため含めず、範囲が確定する掘りごたつ個室のみ抽出。フリードリンク付き宴プランは別プランのためdrinksIncludedはnull。追加料金の記載がないためextraFeesUnknown=true。

## 中国料理 花梨
- 個室: [{"label": "瑠璃", "min": 2, "max": 6}]
- 料金: {"lunch": {"minPerPerson": 6000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "source": "公式サイト（ANAクラウンプラザホテルグランコート名古屋）", "checkedOn": "2026-12-06"}
- 根拠: 「瑠璃（2〜6名）は昼13,000円／夜24,000円から、珊瑚・翡翠・琥珀・水晶（6名〜）は昼39,000円／夜72,000円から。真珠は最大30名（半面）・60名（全面）。料金は税・サービス料込」「平日ランチには個室確約のプラン（6,000円）もあり」
- メモ: 珊瑚・翡翠・琥珀・水晶は下限のみ、真珠は上限のみのため含めず、瑠璃のみ抽出。昼夜の下限額は料理代合計（室単位）の下限で1名あたり最低額に換算できないため、dinnerのminPerPersonはnull（夜の下限は小個室24,000円から）。lunchの最低額は平日ランチ個室確約プラン6,000円。税・サービス料込と明記があるためextraFees=[]、extraFeesUnknown=false。

## スカイレストラン スターゲイト
- 個室: [{"label": "北個室", "min": 2, "max": 5}, {"label": "南個室", "min": 6, "max": 12}]
- 料金: {"lunch": {"minPerPerson": 6500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 12000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（ANAクラウンプラザホテルグランコート名古屋）", "checkedOn": "2026-12-06"}
- 根拠: 「個室2室（北個室2〜5名、南個室6〜12名）。個室利用はランチ6,500円〜、ディナー12,000円以上のコースが条件で、不足分は差額を室料として徴収」
- メモ: 最低額は個室利用条件のコース額。条件に満たない場合は差額が室料として徴収される条件付き料金のためextraFeesUnknown=true。

## 京料理 たん熊 北店
- 個室: [{"label": "お座敷", "min": 4, "max": 4, "seatType": "座敷"}, {"label": "桐（テーブル個室）", "min": 6, "max": 14, "seatType": "テーブル席"}, {"label": "椿（テーブル個室）", "min": 8, "max": 24, "seatType": "テーブル席"}]
- 料金: {"lunch": {"minPerPerson": 5800, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 9000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（ANAクラウンプラザホテルグランコート名古屋）", "checkedOn": "2026-12-06"}
- 根拠: 「お座敷5室（各4名、連結で最大30名）とテーブル個室2室（桐6〜14名、椿8〜24名）」「お座敷は昼平日5,800円／土日祝9,000円・夜12,000円から、テーブル個室は昼5,800円／夜9,000円から」
- メモ: お座敷の連結は最大30名のみで下限不明のため含めない。最低額は1名あたり最低利用額のうち最も低いテーブル個室の額（お座敷は昼土日祝9,000円・夜12,000円からと異なる）。追加料金の記載がないためextraFeesUnknown=true。

## 木曽路 錦店
- 個室: 未抽出
- 料金: {"lunch": {"minPerPerson": 3300, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 5500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（navi.kisoji.co.jp）", "checkedOn": "2026-12-06"}
- 根拠: 「テーブル個室・掘りごたつ個室を多数用意し、個室は4名から利用可。個室の予約条件はコース1名あたり昼3,300円以上／夜5,500円以上。ディナーはサービス料10％」
- メモ: 個室は下限のみで上限・室別定員が不明なため抽出せず。最低額は個室予約条件のコース額（1名あたり）。ディナーはサービス料10％のためextraFeesUnknown=true、昼も追加料金の記載がないためunknown=true。

## 中国料理 柳城
- 個室: [{"label": "個室", "min": 2, "max": 4}, {"label": "個室", "min": 2, "max": 6}, {"label": "個室", "min": 7, "max": 16}]
- 料金: {"lunch": {"minPerPerson": 5300, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 12500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（名古屋観光ホテル）", "checkedOn": "2026-12-06"}
- 根拠: 「個室は2〜4名、2〜6名、7〜16名の3タイプ（室料はそれぞれ2,000円、3,000円、6,000円）」「個室プランは昼コース5,300円から、夜コース12,500円から」
- メモ: 室料はタイプ別に2,000円／3,000円／6,000円と異なるため単一額に確定できずextraFeesUnknown=true。

## 中国飯店 春秋
- 個室: 未抽出
- 料金: 未抽出
- 根拠: 「各個室の定員とコース価格は公式ページで確認できていない」「施設公式の平均予算は昼5,000円、夜15,000円」
- メモ: 個室5室あるが定員・コース価格とも未確認のため抽出せず。平均予算は最低額ではないため使わない。

## レストラン ロワール
- 個室: [{"label": "個室", "min": 6, "max": 10}]
- 料金: {"lunch": {"minPerPerson": 7400, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 11800, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（tokyuhotels.co.jp）", "checkedOn": "2026-12-06"}
- 根拠: 「個室2室（6〜10名）。通常は6名以上・コース利用時のみで室料4,000円。平日限定の少人数プランでは2名から利用でき、人数により室料が変わる（2名33,000円、3〜4名22,000円、5名11,000円）」「コースはランチ7,400円から、ディナー11,800円・14,800円が中心」
- メモ: 通常の個室範囲6〜10名を抽出（平日少人数プランでは2〜5名も利用可だが室料が人数で変わる）。室料は条件付きのためextraFeesUnknown=true。料金はサービス料13％・税込表示。

## 名古屋 なだ万
- 個室: [{"label": "梅の間", "min": 2, "max": 6, "seatType": "掘りごたつ"}, {"label": "桜の間", "min": 2, "max": 8, "seatType": "テーブル席"}, {"label": "蘭の間", "min": 7, "max": 14, "seatType": "掘りごたつ"}]
- 料金: {"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（tokyuhotels.co.jp）・公式サイト（nadaman.co.jp）", "checkedOn": "2026-12-06"}
- 根拠: 「梅の間（掘りごたつ2〜6名、室料3,300円）、桜の間（テーブル2〜8名、室料3,300円）、蘭の間（掘りごたつ7〜14名、室料6,600円）のほか宴会個室3室。表示価格はサービス料・税込」「懐石はミニ懐石8,701円、匠11,808円、花17,402円、桐22,374円、おまかせ28,589円」
- メモ: 宴会個室3室は最大40名規模とあるが室別内訳が不明なため含めない。懐石価格に昼夜の区別がないため最低額に割り当てない。室料はタイプ別に3,300円／6,600円と異なるためextraFeesUnknown=true。

## 錦輝茶寮
- 個室: 未抽出
- 料金: {"lunch": null, "dinner": {"minPerPerson": 8000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": false}, "source": "公式サイト（kinkisaryo.com）", "checkedOn": "2026-12-06"}
- 根拠: 「テーブル個室と掘りごたつ個室があり、個室は2名から最大12名」「要予約の宴席コースは錦8,000円からプレミアム錦輝25,000円まで6種あり、プラス2,000円で2時間飲み放題を付けられる」「営業は夜のみ」
- メモ: 個室は全体の集約幅でタイプ別内訳がないため抽出せず。夜のみ営業のためdinnerに最低額を入れた。飲み放題は+2,000円の任意追加のためdrinksIncluded=false。追加料金の記載がないためextraFeesUnknown=true。

## うなぎの新甫
- 個室: 未抽出
- 料金: 未抽出
- 根拠: 「二階個室は4名様以上（媒体情報）」「コースは極9,000円、誉11,000円、個室確約の煌16,000円の3種」
- メモ: 個室は下限のみで上限・室別定員が不明なため抽出せず。コース価格に昼夜の区別がないため最低額に割り当てず、追加料金の記載もない。
