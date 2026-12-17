-- 既存の文章データ（private_room_detail と初期情報）から、確実に読み取れる
-- 料金と個室定員だけを構造化データへ移行する。推測による補完はしていない。
-- 出典と確認日は初期情報の source_service / source_checked_on を保持する。
-- 実行順序: 0008 → 0009 → 0010 → 0011。0010で列を作ってから実行すること。
-- 既に値が入っている店は上書きしない（再実行しても安全）。
begin;

-- THE KAWABUN NAGOYA: 「4名から12名まで（桐の間など）」「昼は3,200円からのコースがあり」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 3200, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": null, "source": "公式サイト（thekawabunnagoya.com）", "checkedOn": "2026-11-29"}'::jsonb) where name = 'THE KAWABUN NAGOYA' and (meal_pricing is null);

-- 加賀屋 名古屋店: 「個室8室。4名から22名まで」「曜日や時間帯により個室料がかかる場合がある」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（kagaya.co.jp）", "checkedOn": "2026-11-29"}'::jsonb) where name = '加賀屋 名古屋店' and (meal_pricing is null);

-- 名古屋浅田: 「掘りごたつ最大12名、椅子席最大4名」「夕食は17,600円からで、昼は平日7,000円から」「昼の個室料（1室5,500円）と夜の席料が別途かかる」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 7000, "extraFees": [{"label": "個室料", "amount": 5500, "per": "room", "required": true}], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 17600, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "施設公式（towers.jp）・店舗公式（asadayaihei.co.jp）", "checkedOn": "2026-11-29"}'::jsonb) where name = '名古屋浅田' and (meal_pricing is null);

-- 日本料理 京都 つる家: 「テーブル個室11室（2名から16名）と座敷5室（6名から24名）。個室料なし」「夕食は15,000円から」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "テーブル個室", "min": 2, "max": 16, "seatType": "テーブル席"}, {"label": "座敷", "min": 6, "max": 24, "seatType": "座敷"}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": null, "dinner": {"minPerPerson": 15000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "source": "ホテル公式（associa.com）", "checkedOn": "2026-11-29"}'::jsonb) where name = '日本料理 京都 つる家' and (private_rooms is null or meal_pricing is null);

-- エスカイヤクラブ 名古屋店: 「個室は4名から10名まで」「ビジターフィー（1,320円）とサービス料10％がかかる」「営業は17時からで昼食には使えない」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": null, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（esquire-club.co.jp）", "checkedOn": "2026-11-29"}'::jsonb) where name = 'エスカイヤクラブ 名古屋店' and (meal_pricing is null);

-- 飛騨牛一頭家 馬喰一代 名古屋WEST: 「完全個室は2〜4名、4〜6名のタイプのほか、連結で2〜16名まで対応」「ディナーは席料440円（税込）がかかり」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "完全個室", "min": 2, "max": 4}, {"label": "完全個室", "min": 4, "max": 6}, {"label": "連結個室", "min": 2, "max": 16}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": null, "dinner": {"minPerPerson": null, "extraFees": [{"label": "席料", "amount": 440, "per": "person", "required": true}], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（bakuroichidai.jp）", "checkedOn": "2026-12-01"}'::jsonb) where name = '飛騨牛一頭家 馬喰一代 名古屋WEST' and (private_rooms is null or meal_pricing is null);

-- 名駅 なだ万茶寮: 「洋個室3タイプ（2〜6名、4〜10名、12〜30名）」「個室料は1人550円（税込）、5名以下は1部屋3,300円（税込）で、表示価格にはサービス料が含まれる」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "洋個室", "min": 2, "max": 6}, {"label": "洋個室", "min": 4, "max": 10}, {"label": "洋個室", "min": 12, "max": 30}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（nadaman.co.jp）・施設公式（towers.jp）", "checkedOn": "2026-12-01"}'::jsonb) where name = '名駅 なだ万茶寮' and (private_rooms is null or meal_pricing is null);

-- まるや本店 名駅3丁目店: 「テーブル個室1室のみ（4〜6名）。個室料の公式表記なし」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "テーブル個室", "min": 4, "max": 6, "seatType": "テーブル席"}]'::jsonb) where name = 'まるや本店 名駅3丁目店' and (private_rooms is null);

-- 名駅 鮨 Sublime: 「完全個室1室（2〜6名）」「コースはランチ5,500円から最上位25,000円まで」「サービス料10％が別途かかる」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "完全個室", "min": 2, "max": 6}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 5500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（sublime-g.com）", "checkedOn": "2026-12-01"}'::jsonb) where name = '名駅 鮨 Sublime' and (private_rooms is null or meal_pricing is null);

-- 名駅 鉄板焼 牛吟: 「個室料と1室の人数は媒体に明記なし」「コースはランチ5,500円から15,000円までで、価格にサービス料10％が別途加わる場合がある」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 5500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "楽天ぐるなび店舗ページ・一休.comレストラン", "checkedOn": "2026-12-01"}'::jsonb) where name = '名駅 鉄板焼 牛吟' and (meal_pricing is null);

-- 日本料理 呉竹: 「個室は2〜6名と7〜12名の区分。室料は3,000円（2〜6名）／6,000円（7〜12名）。ホール貸切は12〜20名で室料10,000円。鉄板焼カウンター個室（昇龍）2〜5名・室料5,000円」「昼会席8,000円から、夜会席15,000円から」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "個室", "min": 2, "max": 6}, {"label": "個室", "min": 7, "max": 12}, {"label": "ホール貸切", "min": 12, "max": 20}, {"label": "鉄板焼カウンター個室（昇龍）", "min": 2, "max": 5}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 8000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 15000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（nagoyakankohotel.co.jp）", "checkedOn": "2026-12-01"}'::jsonb) where name = '日本料理 呉竹' and (private_rooms is null or meal_pricing is null);

-- 日本料理「源氏」会席コーナー: 「個室はテーブル6〜10名、お座敷各6名、掘りごたつ各4名など最大12名まで。個室利用は大人6名から」「個室料はお座敷・掘りごたつ1室5,500円、テーブル1室10,000円。1人15,000円以上の利用で個室料無料」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "テーブル個室", "min": 6, "max": 10, "seatType": "テーブル席"}, {"label": "お座敷", "min": 6, "max": 6, "seatType": "座敷"}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（nagoya.hiltonjapan.co.jp）", "checkedOn": "2026-12-01"}'::jsonb) where name = '日本料理「源氏」会席コーナー' and (private_rooms is null or meal_pricing is null);

-- 鮨 はなやま: 「テーブル個室1室（2〜4名）、掘りごたつ個室2室（各2〜6名）。掘りごたつ2室をつなげて最大14名まで」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "テーブル個室", "min": 2, "max": 4, "seatType": "テーブル席"}, {"label": "掘りごたつ個室", "min": 2, "max": 6, "seatType": "掘りごたつ"}]'::jsonb) where name = '鮨 はなやま' and (private_rooms is null);

-- 中国料理「王朝」: 「8名の唐・漢、9名の宋、15名の明、組み合わせで24名の明宋」「個室料は1室10,000円だが、大人6名以上の個室利用では不要」「ランチコース8,000円、ディナーコース12,000円と25,000円が目安」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "唐・漢", "min": 8, "max": 8}, {"label": "宋", "min": 9, "max": 9}, {"label": "明", "min": 15, "max": 15}, {"label": "明宋（組み合わせ）", "min": 24, "max": 24}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 8000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 12000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（nagoya.hiltonjapan.co.jp）", "checkedOn": "2026-12-01"}'::jsonb) where name = '中国料理「王朝」' and (private_rooms is null or meal_pricing is null);

-- レストラン ラ・フロレゾン・ドゥ・タケウチ: 「半個室1室（6〜8名）」「個室限定特別コース（ランチ13,000円から／ディナー18,000円から）。個室料なし」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "半個室", "min": 6, "max": 8}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 13000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 18000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（lafloraison-t.jp）", "checkedOn": "2026-12-01"}'::jsonb) where name = 'レストラン ラ・フロレゾン・ドゥ・タケウチ' and (private_rooms is null or meal_pricing is null);

-- スギモト本店: 「完全個室として2名用から8名用まで複数タイプ」「ディナーはサービス料10％が別途かかる」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": null, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（oniku-sugimoto.com）・店舗公式予約サイト（sukiyaki3251.owst.jp）", "checkedOn": "2026-12-01"}'::jsonb) where name = 'スギモト本店' and (meal_pricing is null);

-- 南国酒家 名古屋店: 「大小の個室とVIPルーム」「ランチとディナーで室料が異なる」「ディナーコースは8,500円から20,000円まで」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 8500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（nangokusyuka.co.jp）・ホテル公式（tokyuhotels.co.jp）", "checkedOn": "2026-12-01"}'::jsonb) where name = '南国酒家 名古屋店' and (meal_pricing is null);

-- 鰻う おか冨士: 「6名までの掘りごたつ特別室（VIP席）あり。個室は3名から、個室料は1室1,000円」「夜の会席コース（8,800円／11,000円）」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "掘りごたつ特別室（VIP席）", "min": 3, "max": 6, "seatType": "掘りごたつ"}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": null, "extraFees": [{"label": "個室料", "amount": 1000, "per": "room", "required": true}], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 8800, "extraFees": [{"label": "個室料", "amount": 1000, "per": "room", "required": true}], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（unagi-okafuji.com）・系列公式（sumiyaki-unafuji.com）", "checkedOn": "2026-12-01"}'::jsonb) where name = '鰻う おか冨士' and (private_rooms is null or meal_pricing is null);

-- 叙々苑 名古屋栄店: 「テーブル個室4室18席と和風特別個室4室28席。和風特別個室は別途使用料5％、サービス料5％が加算」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（jojoen.co.jp）", "checkedOn": "2026-12-01"}'::jsonb) where name = '叙々苑 名古屋栄店' and (meal_pricing is null);

-- おたる政寿司 栄店: 「個室1室（4〜8名）」「ランチは税込4,400円からのコースもある」「個室料込みの完全個室確約プランあり」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "個室", "min": 4, "max": 8}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 4400, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（masazushi.co.jp）", "checkedOn": "2026-12-01"}'::jsonb) where name = 'おたる政寿司 栄店' and (private_rooms is null or meal_pricing is null);

-- 料亭 長坂: 「昼は大人4名から、夜は大人3名から」「昼は4,800円の一律コース、夜は5,800円から9,800円までの3種のおまかせコース」「個室料やサービス料はかからない」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 4800, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "dinner": {"minPerPerson": 5800, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "source": "食べログ店舗提供情報（tabelog.com）・Retty（retty.me）", "checkedOn": "2026-12-01"}'::jsonb) where name = '料亭 長坂' and (meal_pricing is null);

-- 御料理 こう太: 「個室2室（4名掛け×1室、8名掛け×1室）」「昼5,500円と7,500円、夜11,000円、13,200円、15,000円」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "4名掛け個室", "min": 4, "max": 4}, {"label": "8名掛け個室", "min": 8, "max": 8}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 5500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 11000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（oryori-kouta.com）", "checkedOn": "2026-12-01"}'::jsonb) where name = '御料理 こう太' and (private_rooms is null or meal_pricing is null);

-- 昇家 池下向陽荘: 「1階「はなれ」（テーブル席8名）と2階の掘りごたつ個室（8名）」「個室は各8名までのため」「コースは飲み放題付きで9,000円、11,000円、14,300円」「営業は夜のみ」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": null, "dinner": {"minPerPerson": 9000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": true}, "source": "公式サイト（shoya.com）", "checkedOn": "2026-12-01"}'::jsonb) where name = '昇家 池下向陽荘' and (meal_pricing is null);

-- うなぎ 和食 しら河 今池ガスビル店: 「テーブル個室5室（2名から）と掘りごたつ個室1室（4〜12名）」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "掘りごたつ個室", "min": 4, "max": 12, "seatType": "掘りごたつ"}]'::jsonb) where name = 'うなぎ 和食 しら河 今池ガスビル店' and (private_rooms is null);

-- RESTAURANT VITRA NAGOYA: 「テーブル個室1室（2〜12名、媒体情報）。個室料あり（媒体により11,000〜12,430円）」「営業はディナーのみ」「コースは9,900円から19,800円までの4種で、別途サービス料13％が加算される」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "テーブル個室", "min": 2, "max": 12, "seatType": "テーブル席"}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": null, "dinner": {"minPerPerson": 9900, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（nagoya.vitra.jp）・一休.comレストラン", "checkedOn": "2026-12-01"}'::jsonb) where name = 'RESTAURANT VITRA NAGOYA' and (private_rooms is null or meal_pricing is null);

-- 中国料理 梨杏: 「個室10室（5〜30名）。個室料は不要だが最低利用額の条件があり、ランチは1名6,000円〜、ディナーは平日1名10,000円〜・土日祝15,000円〜のコース利用が必要」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 6000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "dinner": {"minPerPerson": 10000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "source": "公式サイト（associa.com）", "checkedOn": "2026-12-06"}'::jsonb) where name = '中国料理 梨杏' and (meal_pricing is null);

-- 鉄板焼 那古亭: 「個室は1室のみ（5〜10名。公式FAQでは6〜10名と表記が揺れる）。個室料は不要だが最低利用額の条件があり、ランチ1名16,000円〜／ディナー1名28,000円〜」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 16000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "dinner": {"minPerPerson": 28000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "source": "公式サイト（associa.com）", "checkedOn": "2026-12-06"}'::jsonb) where name = '鉄板焼 那古亭' and (meal_pricing is null);

-- フランス料理 ミクニ ナゴヤ: 「個室は1室のみ（5〜12名。公式FAQでは6〜12名と表記が揺れる）。個室料は不要だが最低利用額の条件があり、ランチ1名12,500円以上、ディナーは1名22,000円以上」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 12500, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "dinner": {"minPerPerson": 22000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "source": "公式サイト（associa.com）", "checkedOn": "2026-12-06"}'::jsonb) where name = 'フランス料理 ミクニ ナゴヤ' and (meal_pricing is null);

-- 人形町今半 名古屋ミッドランドスクエア店: 「楓の間2〜4名、竹の間〜4名、梅の間・檜の間4〜6名、松の間6〜8名、萩の間は掘りごたつ2名。桐の間は貸切14〜20名」「窓付き個室と桐の間の貸切は個室料が別途必要。サービス料12％」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "楓の間", "min": 2, "max": 4}, {"label": "梅の間・檜の間", "min": 4, "max": 6}, {"label": "松の間", "min": 6, "max": 8}, {"label": "萩の間", "min": 2, "max": 2, "seatType": "掘りごたつ"}, {"label": "桐の間（貸切）", "min": 14, "max": 20}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（人形町今半）・施設公式（ミッドランドスクエア）", "checkedOn": "2026-12-06"}'::jsonb) where name = '人形町今半 名古屋ミッドランドスクエア店' and (private_rooms is null or meal_pricing is null);

-- 李昇 本館: 「VIP個室（掘りごたつ2名、テーブル8名、円形テーブル6名、各1室。VIP室料1人1,000円）。2階にソファー個室（4名×2室、5名×2室、6名×6室）、3階に掘りごたつ個室（6名×2室、9名×2室、10名×4室）」「飲み放題付きの宴コースは11,000円から17,050円まで」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "VIP個室", "min": 2, "max": 2, "seatType": "掘りごたつ"}, {"label": "VIP個室", "min": 8, "max": 8, "seatType": "テーブル席"}, {"label": "VIP個室", "min": 6, "max": 6, "seatType": "円形テーブル"}, {"label": "ソファー個室", "min": 4, "max": 4, "seatType": "ソファー席"}, {"label": "ソファー個室", "min": 5, "max": 5, "seatType": "ソファー席"}, {"label": "ソファー個室", "min": 6, "max": 6, "seatType": "ソファー席"}, {"label": "掘りごたつ個室", "min": 6, "max": 6, "seatType": "掘りごたつ"}, {"label": "掘りごたつ個室", "min": 9, "max": 9, "seatType": "掘りごたつ"}, {"label": "掘りごたつ個室", "min": 10, "max": 10, "seatType": "掘りごたつ"}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": null, "dinner": {"minPerPerson": 11000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": true}, "source": "公式サイト（shoya.com）", "checkedOn": "2026-12-06"}'::jsonb) where name = '李昇 本館' and (private_rooms is null or meal_pricing is null);

-- 本格会席 川越: 「個室あり（室数・定員は公式ページで未確認）」「個室利用時はサービス料10％」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（kawagoe-nagoya.com）", "checkedOn": "2026-12-06"}'::jsonb) where name = '本格会席 川越' and (meal_pricing is null);

-- お料理 もりかみ: 「個室は4名席と6名席の2室で、連結すると最大10名まで対応する。部屋の指定は3名から可能で、2名で使う場合は部屋代5,000円が別途かかる」「おまかせコースは14,300円と18,700円」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": null, "dinner": {"minPerPerson": 14300, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（oryouri-morikami.com）", "checkedOn": "2026-12-06"}'::jsonb) where name = 'お料理 もりかみ' and (meal_pricing is null);

-- 天麩羅懐石 凛: 「全席個室（4名用、6名用はパーティション仕切り、8名用、10名用、12名用）」「コースは極15,000円、至高18,000円、雅20,000円の3段階」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "個室（4名用）", "min": 4, "max": 4}, {"label": "個室（6名用）", "min": 6, "max": 6}, {"label": "個室（8名用）", "min": 8, "max": 8}, {"label": "個室（10名用）", "min": 10, "max": 10}, {"label": "個室（12名用）", "min": 12, "max": 12}]'::jsonb) where name = '天麩羅懐石 凛' and (private_rooms is null);

-- 神楽家: 「テーブル個室（2名〜）、蔵を改装した掘りごたつ個室（6〜10名）、日本庭園を臨む個室（最大40名）」「夜会席は12,100円から」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "蔵を改装した掘りごたつ個室", "min": 6, "max": 10, "seatType": "掘りごたつ"}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": null, "dinner": {"minPerPerson": 12100, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（kaguraya-nagoya.com）", "checkedOn": "2026-12-06"}'::jsonb) where name = '神楽家' and (private_rooms is null or meal_pricing is null);

-- 中国料理 花梨: 「瑠璃（2〜6名）は昼13,000円／夜24,000円から、珊瑚・翡翠・琥珀・水晶（6名〜）は昼39,000円／夜72,000円から。真珠は最大30名（半面）・60名（全面）。料金は税・サービス料込」「平日ランチには個室確約のプラン（6,000円）もあり」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "瑠璃", "min": 2, "max": 6}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 6000, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": false, "drinksIncluded": null}, "source": "公式サイト（ANAクラウンプラザホテルグランコート名古屋）", "checkedOn": "2026-12-06"}'::jsonb) where name = '中国料理 花梨' and (private_rooms is null or meal_pricing is null);

-- スカイレストラン スターゲイト: 「個室2室（北個室2〜5名、南個室6〜12名）。個室利用はランチ6,500円〜、ディナー12,000円以上のコースが条件で、不足分は差額を室料として徴収」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "北個室", "min": 2, "max": 5}, {"label": "南個室", "min": 6, "max": 12}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 6500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 12000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（ANAクラウンプラザホテルグランコート名古屋）", "checkedOn": "2026-12-06"}'::jsonb) where name = 'スカイレストラン スターゲイト' and (private_rooms is null or meal_pricing is null);

-- 京料理 たん熊 北店: 「お座敷5室（各4名、連結で最大30名）とテーブル個室2室（桐6〜14名、椿8〜24名）」「お座敷は昼平日5,800円／土日祝9,000円・夜12,000円から、テーブル個室は昼5,800円／夜9,000円から」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "お座敷", "min": 4, "max": 4, "seatType": "座敷"}, {"label": "桐（テーブル個室）", "min": 6, "max": 14, "seatType": "テーブル席"}, {"label": "椿（テーブル個室）", "min": 8, "max": 24, "seatType": "テーブル席"}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 5800, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 9000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（ANAクラウンプラザホテルグランコート名古屋）", "checkedOn": "2026-12-06"}'::jsonb) where name = '京料理 たん熊 北店' and (private_rooms is null or meal_pricing is null);

-- 木曽路 錦店: 「テーブル個室・掘りごたつ個室を多数用意し、個室は4名から利用可。個室の予約条件はコース1名あたり昼3,300円以上／夜5,500円以上。ディナーはサービス料10％」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 3300, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 5500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（navi.kisoji.co.jp）", "checkedOn": "2026-12-06"}'::jsonb) where name = '木曽路 錦店' and (meal_pricing is null);

-- 中国料理 柳城: 「個室は2〜4名、2〜6名、7〜16名の3タイプ（室料はそれぞれ2,000円、3,000円、6,000円）」「個室プランは昼コース5,300円から、夜コース12,500円から」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "個室", "min": 2, "max": 4}, {"label": "個室", "min": 2, "max": 6}, {"label": "個室", "min": 7, "max": 16}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 5300, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 12500, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（名古屋観光ホテル）", "checkedOn": "2026-12-06"}'::jsonb) where name = '中国料理 柳城' and (private_rooms is null or meal_pricing is null);

-- レストラン ロワール: 「個室2室（6〜10名）。通常は6名以上・コース利用時のみで室料4,000円。平日限定の少人数プランでは2名から利用でき、人数により室料が変わる（2名33,000円、3〜4名22,000円、5名11,000円）」「コースはランチ7,400円から、ディナー11,800円・14,800円が中心」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "個室", "min": 6, "max": 10}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": 7400, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": 11800, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（tokyuhotels.co.jp）", "checkedOn": "2026-12-06"}'::jsonb) where name = 'レストラン ロワール' and (private_rooms is null or meal_pricing is null);

-- 名古屋 なだ万: 「梅の間（掘りごたつ2〜6名、室料3,300円）、桜の間（テーブル2〜8名、室料3,300円）、蘭の間（掘りごたつ7〜14名、室料6,600円）のほか宴会個室3室。表示価格はサービス料・税込」「懐石はミニ懐石8,701円、匠11,808円、花17,402円、桐22,374円、おまかせ28,589円」
update public.restaurants set private_rooms = coalesce(private_rooms, '[{"label": "梅の間", "min": 2, "max": 6, "seatType": "掘りごたつ"}, {"label": "桜の間", "min": 2, "max": 8, "seatType": "テーブル席"}, {"label": "蘭の間", "min": 7, "max": 14, "seatType": "掘りごたつ"}]'::jsonb), meal_pricing = coalesce(meal_pricing, '{"lunch": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "dinner": {"minPerPerson": null, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": null}, "source": "公式サイト（tokyuhotels.co.jp）・公式サイト（nadaman.co.jp）", "checkedOn": "2026-12-06"}'::jsonb) where name = '名古屋 なだ万' and (private_rooms is null or meal_pricing is null);

-- 錦輝茶寮: 「テーブル個室と掘りごたつ個室があり、個室は2名から最大12名」「要予約の宴席コースは錦8,000円からプレミアム錦輝25,000円まで6種あり、プラス2,000円で2時間飲み放題を付けられる」「営業は夜のみ」
update public.restaurants set meal_pricing = coalesce(meal_pricing, '{"lunch": null, "dinner": {"minPerPerson": 8000, "extraFees": [], "extraFeesUnknown": true, "drinksIncluded": false}, "source": "公式サイト（kinkisaryo.com）", "checkedOn": "2026-12-06"}'::jsonb) where name = '錦輝茶寮' and (meal_pricing is null);

commit;
