import { Children, cloneElement, isValidElement, useId, useRef, useState, type ReactElement } from 'react';
import { Building2, Lock, Clock, Phone, Star, FileText } from 'lucide-react';
import { readDraft } from '../lib/drafts';
import type { ExtraFee, MealPrice, PrivateRoomUnit } from '../types';
import {
  hasDuplicateRestaurantName, initialInfoVisibility, missingRestaurantFields, statusLabels,
  type AdminRestaurant, type InitialInfoFields, type RestaurantForm, type Status,
} from '../lib/adminRestaurants';

const GENRES = ['寿司', '日本料理', '京懐石', '日本料理・創作', '鉄板焼・ステーキ', 'フレンチ', 'フレンチ・創作', 'イタリアン', '中国料理', '焼肉', 'しゃぶしゃぶ', '天ぷら', 'うなぎ', 'その他'];
const REGIONS = ['関東', '関西', '東海', '九州', '北海道・東北', '中国・四国'] as const;
const PRIVATE_ROOM_TYPES = ['完全個室', '半個室', '部屋個室', 'なし'] as const;
const PAYMENT_OPTIONS = ['現金', 'クレジットカード', 'QRコード決済', '電子マネー', '法人請求書払い', 'デビットカード'];

const INITIAL: RestaurantForm = {
  name: '',
  nameEn: '',
  genre: '寿司',
  region: '関東',
  area: '',
  address: '',
  nearestStation: '',
  privateRoomType: '完全個室',
  privateRoomDetail: '',
  courseType: '',
  priceRange: '',
  avgPricePerPerson: 0,
  businessSpecs: { serviceQuality: null, quietness: null, accessEase: null, confidentiality: null, ambiance: null },
  serviceLevel: 0,
  drinkAllInclusive: false,
  paymentMethods: [],
  tags: [],
  imageUrl: '',
  description: '',
  recommendedFor: [],
  tel: '',
  openHours: '',
  closedDays: '',
  capacity: 0,
  privateRoomCapacity: '',
  parkingAvailable: false,
  taxiEase: 3,
  dressCode: 'スマートカジュアル',
  reservationStatus: '要予約',
  reservationUrl: '',
  officialUrl: '',
  smokingPolicy: '禁煙',
  receiptAvailable: null,
  stationWalkMinutes: null,
  invoiceAvailable: null,
  suitableScenes: '',
  unsuitableScenes: '',
  operatorComment: '',
  mealPricing: null,
  privateRooms: null,
};

function Section({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
        <Icon size={18} className="text-indigo-500" />
        <h3 className="font-semibold text-slate-800">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  const id = useId();
  function labelInput(node: React.ReactNode): React.ReactNode {
    if (!isValidElement(node)) return node;
    if (node.type === 'input' || node.type === 'select' || node.type === 'textarea') {
      return cloneElement(node as ReactElement<{ id: string }>, { id });
    }
    if (node.type === 'div') {
      const wrapper = node as ReactElement<{ children: React.ReactNode }>;
      return cloneElement(wrapper, {}, Children.map(wrapper.props.children, labelInput));
    }
    return node;
  }
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {Children.map(children, labelInput)}
    </div>
  );
}

const actionCls = "px-4 py-2 rounded-lg bg-slate-900 text-white disabled:opacity-50";
const inputCls = "w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-400 transition-colors";

const selectCls = "w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-400 transition-colors bg-white appearance-none cursor-pointer";

function todayInTokyo() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo' }).format(new Date());
}

export default function AdminRestaurantForm({
  row, local, busy, areaOptions = [], priceRangeOptions = [], existingNames = [], initialInfoDraft, onSave,
}: {
  row?: AdminRestaurant;
  local: boolean;
  busy: boolean;
  areaOptions?: string[];
  priceRangeOptions?: string[];
  existingNames?: string[];
  initialInfoDraft?: InitialInfoFields;
  onSave: (form: RestaurantForm, status: Status, initialInfo?: InitialInfoFields) => void;
}) {
  const [form, setForm] = useState<RestaurantForm>(() => {
    if (row) return { ...row.restaurant, receiptAvailable: row.receiptAvailable };
    return local ? readDraft('executive-dining:listing-draft:v1', INITIAL) : INITIAL;
  });
  const ref = useRef<HTMLFormElement>(null);
  const [validation, setValidation] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [sceneInput, setSceneInput] = useState('');
  const areaListId = useId();
  const priceRangeListId = useId();
  const existingInitialInfo = row?.initialInfo[0];
  const [initialInfo, setInitialInfo] = useState<InitialInfoFields>(() => initialInfoDraft ?? {
    summary: existingInitialInfo?.summary ?? '',
    source_service: existingInitialInfo?.source_service ?? '',
    source_checked_on: existingInitialInfo?.source_checked_on ?? todayInTokyo(),
  });
  const duplicateName = hasDuplicateRestaurantName(form.name, existingNames);

  const update = <K extends keyof RestaurantForm,>(key: K, value: RestaurantForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const updateSpec = (key: keyof RestaurantForm['businessSpecs'], value: number | null) =>
    setForm((prev) => ({ ...prev, businessSpecs: { ...prev.businessSpecs, [key]: value } }));

  const mealPrice = (meal: 'lunch' | 'dinner'): MealPrice =>
    form.mealPricing?.[meal] ?? { minPerPerson: null, extraFees: [], extraFeesUnknown: false, drinksIncluded: null };
  const updateMeal = (meal: 'lunch' | 'dinner', patch: Partial<MealPrice>) =>
    setForm((prev) => ({
      ...prev,
      mealPricing: { ...prev.mealPricing, [meal]: { ...mealPrice(meal), ...patch } },
    }));
  const updateFee = (meal: 'lunch' | 'dinner', index: number, patch: Partial<ExtraFee>) =>
    updateMeal(meal, {
      extraFees: mealPrice(meal).extraFees.map((fee, i) => (i === index ? { ...fee, ...patch } : fee)),
    });
  const rooms: PrivateRoomUnit[] = form.privateRooms ?? [];
  const updateRoom = (index: number, patch: Partial<PrivateRoomUnit>) =>
    update('privateRooms', rooms.map((room, i) => (i === index ? { ...room, ...patch } : room)));

  const addTag = () => {
    if (tagInput.trim() && !form.tags.includes(tagInput.trim())) {
      update('tags', [...form.tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => update('tags', form.tags.filter((t) => t !== tag));

  const addScene = () => {
    if (sceneInput.trim() && !form.recommendedFor.includes(sceneInput.trim())) {
      update('recommendedFor', [...form.recommendedFor, sceneInput.trim()]);
      setSceneInput('');
    }
  };

  const removeScene = (s: string) => update('recommendedFor', form.recommendedFor.filter((x) => x !== s));

  const togglePayment = (method: string) => {
    const current = form.paymentMethods;
    if (current.includes(method)) {
      update('paymentMethods', current.filter((m) => m !== method));
    } else {
      update('paymentMethods', [...current, method]);
    }
  };

  function save(status: Status) {
    const missing: string[] = [...missingRestaurantFields(form)];
    const hasInitialInfoInput = Boolean(initialInfo.summary.trim() || initialInfo.source_service.trim());
    if (existingInitialInfo || hasInitialInfoInput) {
      if (!initialInfo.summary.trim()) missing.push('初期情報の要約');
      if (!initialInfo.source_service.trim()) missing.push('初期情報の出典');
      if (!initialInfo.source_checked_on) missing.push('初期情報の確認日');
    }
    setValidation(missing);
    if (missing.length || !ref.current?.reportValidity()) return;
    if (duplicateName && !window.confirm(`同名の店舗「${form.name.trim()}」が既に登録されています。このまま保存しますか？`)) return;
    onSave(form, status, hasInitialInfoInput ? {
      summary: initialInfo.summary.trim(),
      source_service: initialInfo.source_service.trim(),
      source_checked_on: initialInfo.source_checked_on,
    } : undefined);
  }

  return (
    <form ref={ref} className="space-y-6" onSubmit={(event) => event.preventDefault()}>
      <div className="sticky top-[73px] min-[761px]:top-[89px] z-10 bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
        <strong>状態：{statusLabels[row?.status ?? 'draft']}</strong>
        {row?.status === 'withdrawn' ? (
          <button type="button" className={actionCls} disabled={busy} onClick={() => save('withdrawn')}>変更を保存</button>
        ) : (
          <>
            <button type="button" className={actionCls} disabled={busy} onClick={() => save('draft')}>下書きとして保存</button>
            <button type="button" className={actionCls} disabled={busy} onClick={() => save('published')}>公開として保存</button>
          </>
        )}
      </div>
      {validation.length > 0 && <p role="alert" className="text-red-700">入力が必要な項目：{validation.join('、')}</p>}
      <Section title="基本情報" icon={Building2}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="店舗名（日本語）" required>
            <input type="text" required value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="銀座 久兵衛" className={inputCls} />
          </Field>
          <Field label="店舗名（英語）">
            <input type="text" value={form.nameEn} onChange={(e) => update('nameEn', e.target.value)} placeholder="Ginza Kyubey" className={inputCls} />
          </Field>
        </div>
        {duplicateName && (
          <p role="alert" className="text-sm text-amber-700">同名の店舗が既に登録されています。保存前に確認してください。</p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="料理ジャンル" required>
            <select value={form.genre} onChange={(e) => update('genre', e.target.value)} className={selectCls}>
              {[...new Set([...GENRES, form.genre])].map((g) => <option key={g}>{g}</option>)}
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="地方" required>
            <select value={form.region} onChange={(e) => update('region', e.target.value as typeof form.region)} className={selectCls}>
              {REGIONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="エリア" required>
            <div>
              <input type="text" required list={areaListId} value={form.area} onChange={(e) => update('area', e.target.value)} placeholder="名駅 / 伏見 / 栄..." className={inputCls} />
              <datalist id={areaListId}>
                {areaOptions.map((area) => <option key={area} value={area} />)}
              </datalist>
            </div>
          </Field>
        </div>
        <Field label="住所" required>
          <input type="text" required value={form.address} onChange={(e) => update('address', e.target.value)} placeholder="東京都中央区銀座8-7-6" className={inputCls} />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="最寄り駅" required>
            <input type="text" required value={form.nearestStation} onChange={(e) => update('nearestStation', e.target.value)} placeholder="銀座駅" className={inputCls} />
          </Field>
          <Field label="タクシーの捕まえやすさ">
            <select value={form.taxiEase} onChange={(e) => update('taxiEase', Number(e.target.value))} className={selectCls}>
              <option value={0}>未確認</option>
              {[1, 2, 3, 4, 5].map((v) => <option key={v} value={v}>{v} - {['非常に悪い', '悪い', '普通', '良い', '非常に良い'][v - 1]}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="駅からの徒歩分数">
            <input type="number" min={0} max={60} value={form.stationWalkMinutes ?? ''} onChange={(e) => update('stationWalkMinutes', e.target.value === '' ? null : Number(e.target.value))} placeholder="例：3（未確認は空欄）" className={inputCls} />
          </Field>
          <Field label="運営の一言（一覧カードに表示）">
            <input type="text" maxLength={120} value={form.operatorComment ?? ''} onChange={(e) => update('operatorComment', e.target.value)} placeholder="空欄なら初期情報の冒頭文を表示" className={inputCls} />
          </Field>
        </div>
        <div className="flex items-center gap-3">
          <input type="checkbox" id="parking" checked={form.parkingAvailable} onChange={(e) => update('parkingAvailable', e.target.checked)} className="w-4 h-4 rounded accent-indigo-500 cursor-pointer" />
          <label htmlFor="parking" className="text-sm text-slate-700 cursor-pointer">駐車場あり</label>
        </div>
      </Section>
      <Section title="個室と会食条件" icon={Lock}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="個室タイプ" required>
            <select value={form.privateRoomType} onChange={(e) => update('privateRoomType', e.target.value as typeof form.privateRoomType)} className={selectCls}>
              {PRIVATE_ROOM_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="個室収容人数">
            <input type="text" value={form.privateRoomCapacity} onChange={(e) => update('privateRoomCapacity', e.target.value)} placeholder="2〜8名 × 3室" className={inputCls} />
          </Field>
        </div>
        <Field label="個室の詳細説明">
          <textarea rows={3} value={form.privateRoomDetail} onChange={(e) => update('privateRoomDetail', e.target.value)} placeholder="防音性能、広さ、設備、雰囲気などを具体的に。" className={`${inputCls} resize-none`} />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="コース形態">
            <input type="text" value={form.courseType} onChange={(e) => update('courseType', e.target.value)} placeholder="おまかせコース / 会席コース..." className={inputCls} />
          </Field>
          <Field label="ドレスコード">
            <select value={form.dressCode} onChange={(e) => update('dressCode', e.target.value)} className={selectCls}>
              {[...new Set([form.dressCode, '指定なし', 'スマートカジュアル', 'スマートカジュアル以上', 'スマートエレガント以上', 'フォーマル'])].map((d) => <option key={d}>{d}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="総収容人数">
            <input type="number" value={form.capacity || ''} onChange={(e) => update('capacity', Number(e.target.value))} min={0} className={inputCls} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-4">
          <Field label="予約可否">
            <select value={form.reservationStatus ?? ''} onChange={(e) => update('reservationStatus', (e.target.value || null) as RestaurantForm['reservationStatus'])} className={selectCls}>
              <option value="">未確認</option>
              <option value="要予約">要予約</option>
              <option value="可能">予約可能</option>
              <option value="不可能">予約不可</option>
            </select>
          </Field>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="drink" checked={form.drinkAllInclusive} onChange={(e) => update('drinkAllInclusive', e.target.checked)} className="w-4 h-4 rounded accent-indigo-500 cursor-pointer" />
            <label htmlFor="drink" className="text-sm text-slate-700 cursor-pointer">飲み放題プランあり</label>
          </div>
        </div>
        <Field label="支払い方法">
          <div className="flex flex-wrap gap-2 mt-1">
            {PAYMENT_OPTIONS.map((method) => (
              <button
                key={method}
                type="button"
                aria-pressed={form.paymentMethods.includes(method)}
                onClick={() => togglePayment(method)}
                className={`px-3 py-1.5 rounded-full text-sm border transition-colors cursor-pointer ${
                  form.paymentMethods.includes(method)
                    ? 'bg-indigo-500 text-white border-indigo-500'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                }`}
              >
                {method}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="公式URL">
            <div>
              <input type="url" className={inputCls} value={form.officialUrl ?? ''} onChange={(e) => update('officialUrl', e.target.value)} placeholder="https://example.com/" />
              <p className="mt-1 text-xs text-slate-500">店舗や運営会社の公式ページです。</p>
            </div>
          </Field>
          <Field label="予約URL">
            <div>
              <input type="url" className={inputCls} value={form.reservationUrl ?? ''} onChange={(e) => update('reservationUrl', e.target.value)} placeholder="https://example.com/reserve" />
              <p className="mt-1 text-xs text-slate-500">予約専用ページが公式URLと別にある場合に入力します。</p>
            </div>
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="喫煙">
            <select className={selectCls} value={form.smokingPolicy ?? ''} onChange={(e) => update('smokingPolicy', (e.target.value || null) as RestaurantForm['smokingPolicy'])}>
              <option value="">未確認</option>
              {['喫煙可', '喫煙室あり', '禁煙'].map((value) => <option key={value}>{value}</option>)}
            </select>
          </Field>
          <Field label="領収書">
            <select className={selectCls} value={form.receiptAvailable === null ? '' : String(form.receiptAvailable)} onChange={(e) => update('receiptAvailable', e.target.value === '' ? null : e.target.value === 'true')}>
              <option value="">未確認</option>
              <option value="true">対応可</option>
              <option value="false">対応不可</option>
            </select>
          </Field>
          <Field label="インボイス対応領収書">
            <select className={selectCls} value={form.invoiceAvailable == null ? '' : String(form.invoiceAvailable)} onChange={(e) => update('invoiceAvailable', e.target.value === '' ? null : e.target.value === 'true')}>
              <option value="">未確認</option>
              <option value="true">対応可</option>
              <option value="false">対応不可</option>
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="向いている場面">
            <textarea rows={2} maxLength={300} value={form.suitableScenes ?? ''} onChange={(e) => update('suitableScenes', e.target.value)} placeholder="例：役員同士の静かな会食、海外ゲストの接待" className={`${inputCls} resize-none`} />
          </Field>
          <Field label="向いていない場面・注意点">
            <textarea rows={2} maxLength={300} value={form.unsuitableScenes ?? ''} onChange={(e) => update('unsuitableScenes', e.target.value)} placeholder="例：大人数の宴会には不向き。個室料が別途かかる" className={`${inputCls} resize-none`} />
          </Field>
        </div>
        <h4 className="font-medium">接客レベル</h4>
        <p className="text-sm text-slate-500">接客の総合レベルを⭐️で評価してください。</p>
        <div className="flex items-center gap-2 mt-2">
          {[1, 2, 3, 4, 5].map((v) => (
            <button
              key={v}
              type="button"
              aria-label={`接客レベル ${v}`}
              aria-pressed={form.serviceLevel === v}
              onClick={() => update('serviceLevel', v)}
              className="cursor-pointer transition-transform hover:scale-110"
            >
              <Star
                size={28}
                className={v <= form.serviceLevel ? 'text-yellow-400 fill-yellow-400' : 'text-slate-300'}
              />
            </button>
          ))}
          <span className="ml-2 text-sm text-slate-500">
            {['未確認', '要改善', '普通', '良い', '非常に良い', '最高水準'][form.serviceLevel]}
          </span>
        </div>
        <h4 className="font-medium">会食条件の評価</h4>
        <p className="text-sm text-slate-500">各項目を1〜5で評価してください（5が最高）。未確認の項目は「未確認」のままにしてください。未確認の項目は表示されません。</p>
        <div className="space-y-4">
          {([
            ['serviceQuality', '接客の洗練さ', '礼儀、日英対応、所作の丁寧さ'],
            ['quietness', '静かさ', '話しやすさ、BGMの音量、隣席との距離'],
            ['accessEase', 'アクセスのしやすさ', '最寄り駅からの距離、迷いにくさ'],
            ['confidentiality', '機密性', '個室の防音、視線の遮蔽、声の漏れにくさ'],
            ['ambiance', '雰囲気・格式', '空間の品格、接待相手への印象'],
          ] as const).map(([key, label, desc]) => (
            <div key={key} className="flex items-start gap-4">
              <div className="flex-1">
                <div className="font-medium text-slate-700 text-sm">{label}</div>
                <div className="text-xs text-slate-400">{desc}</div>
              </div>
              <select
                aria-label={label}
                value={form.businessSpecs[key] ?? ""}
                onChange={(e) => updateSpec(key, e.target.value ? Number(e.target.value) : null)}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-400 bg-white cursor-pointer"
              >
                <option value="">未確認</option>
                {[1, 2, 3, 4, 5].map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
          ))}
        </div>
      </Section>
      <Section title="料金と個室の定員（検索判定用）" icon={FileText}>
        <p className="text-sm text-slate-500">
          予算検索と人数検索の判定に使う項目です。公式サイトなどの一次情報で確認できたものだけを入力し、確認できない項目は空欄（要確認）のままにしてください。平均単価や昼夜の区別がない価格帯からは入力しないでください。
        </p>
        {(['lunch', 'dinner'] as const).map((meal) => {
          const price = mealPrice(meal);
          const label = meal === 'lunch' ? '昼' : '夜';
          return (
            <div key={meal} className="space-y-3 border-t border-slate-100 pt-4">
              <h4 className="font-medium">{label}の料金</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={`${label}の最低額（1人・円）`}>
                  <input type="number" min={0} value={price.minPerPerson ?? ''} onChange={(e) => updateMeal(meal, { minPerPerson: e.target.value === '' ? null : Number(e.target.value) })} placeholder="未確認は空欄" className={inputCls} />
                </Field>
                <Field label="飲み物代">
                  <select value={price.drinksIncluded === null ? '' : String(price.drinksIncluded)} onChange={(e) => updateMeal(meal, { drinksIncluded: e.target.value === '' ? null : e.target.value === 'true' })} className={selectCls}>
                    <option value="">未確認</option>
                    <option value="true">込み</option>
                    <option value="false">別</option>
                  </select>
                </Field>
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" id={`fees-unknown-${meal}`} checked={price.extraFeesUnknown} onChange={(e) => updateMeal(meal, { extraFeesUnknown: e.target.checked })} className="w-4 h-4 rounded accent-indigo-500 cursor-pointer" />
                <label htmlFor={`fees-unknown-${meal}`} className="text-sm text-slate-700 cursor-pointer">必須追加料金があるが金額が確定しない（条件付き・サービス料％など）</label>
              </div>
              {price.extraFees.map((fee, index) => (
                <div key={index} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end">
                  <Field label="追加料金の名称">
                    <input type="text" value={fee.label} onChange={(e) => updateFee(meal, index, { label: e.target.value })} placeholder="個室料" className={inputCls} />
                  </Field>
                  <Field label="金額（円）">
                    <input type="number" min={0} value={fee.amount || ''} onChange={(e) => updateFee(meal, index, { amount: Number(e.target.value) })} className={inputCls} />
                  </Field>
                  <Field label="単位">
                    <select value={fee.per} onChange={(e) => updateFee(meal, index, { per: e.target.value as ExtraFee['per'] })} className={selectCls}>
                      <option value="person">1人</option>
                      <option value="room">1室</option>
                    </select>
                  </Field>
                  <Field label="必須かどうか">
                    <select value={String(fee.required)} onChange={(e) => updateFee(meal, index, { required: e.target.value === 'true' })} className={selectCls}>
                      <option value="true">必須</option>
                      <option value="false">任意</option>
                    </select>
                  </Field>
                  <button type="button" className="px-3 py-2.5 text-sm text-red-600 cursor-pointer" onClick={() => updateMeal(meal, { extraFees: price.extraFees.filter((_, i) => i !== index) })}>削除</button>
                </div>
              ))}
              <button type="button" className="px-3 py-2 text-sm border border-slate-200 rounded-xl cursor-pointer" onClick={() => updateMeal(meal, { extraFees: [...price.extraFees, { label: '個室料', amount: 0, per: 'room', required: true }] })}>
                {label}の追加料金を追加
              </button>
            </div>
          );
        })}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="料金の出典">
            <input type="text" value={form.mealPricing?.source ?? ''} onChange={(e) => setForm((prev) => ({ ...prev, mealPricing: { ...prev.mealPricing, source: e.target.value } }))} placeholder="公式サイト（example.com）" className={inputCls} />
          </Field>
          <Field label="料金の確認日">
            <input type="date" value={form.mealPricing?.checkedOn ?? ''} onChange={(e) => setForm((prev) => ({ ...prev, mealPricing: { ...prev.mealPricing, checkedOn: e.target.value } }))} className={inputCls} />
          </Field>
        </div>
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <h4 className="font-medium">個室ごとの定員</h4>
          <p className="text-sm text-slate-500">個室タイプごとに最小・最大人数を入力してください。集約された人数幅だけでは入力しないでください。</p>
          {rooms.map((room, index) => (
            <div key={index} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end">
              <Field label="個室の名称">
                <input type="text" value={room.label ?? ''} onChange={(e) => updateRoom(index, { label: e.target.value })} placeholder="洋個室" className={inputCls} />
              </Field>
              <Field label="最小人数">
                <input type="number" min={1} value={room.min || ''} onChange={(e) => updateRoom(index, { min: Number(e.target.value) })} className={inputCls} />
              </Field>
              <Field label="最大人数">
                <input type="number" min={1} value={room.max || ''} onChange={(e) => updateRoom(index, { max: Number(e.target.value) })} className={inputCls} />
              </Field>
              <Field label="席の種類">
                <input type="text" value={room.seatType ?? ''} onChange={(e) => updateRoom(index, { seatType: e.target.value })} placeholder="掘りごたつ" className={inputCls} />
              </Field>
              <button type="button" className="px-3 py-2.5 text-sm text-red-600 cursor-pointer" onClick={() => update('privateRooms', rooms.filter((_, i) => i !== index))}>削除</button>
            </div>
          ))}
          <button type="button" className="px-3 py-2 text-sm border border-slate-200 rounded-xl cursor-pointer" onClick={() => update('privateRooms', [...rooms, { label: '', min: 2, max: 6, seatType: '' }])}>
            個室タイプを追加
          </button>
        </div>
      </Section>
      <Section title="価格と営業" icon={Clock}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="価格帯（表示用）" required>
            <div>
              <input type="text" required list={priceRangeListId} value={form.priceRange} onChange={(e) => update('priceRange', e.target.value)} placeholder="¥10,000〜¥25,000" className={inputCls} />
              <datalist id={priceRangeListId}>
                {priceRangeOptions.map((priceRange) => <option key={priceRange} value={priceRange} />)}
              </datalist>
            </div>
          </Field>
          <Field label="1名あたり平均単価（円・参考。検索判定には使いません）">
            <input type="number" value={form.avgPricePerPerson || ''} onChange={(e) => update('avgPricePerPerson', Number(e.target.value))} min={0} placeholder="30000" className={inputCls} />
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="電話番号">
            <input type="tel" value={form.tel} onChange={(e) => update('tel', e.target.value)} placeholder="03-0000-0000" className={inputCls} />
          </Field>
          <Field label="定休日">
            <input type="text" value={form.closedDays} onChange={(e) => update('closedDays', e.target.value)} placeholder="日曜・祝日" className={inputCls} />
          </Field>
        </div>
        <Field label="営業時間">
          <input type="text" value={form.openHours} onChange={(e) => update('openHours', e.target.value)} placeholder="12:00〜14:00 / 17:30〜22:00" className={inputCls} />
        </Field>
      </Section>
      <Section title="説明と写真" icon={Phone}>
        <Field label="店舗説明">
          <textarea rows={3} value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="店舗の特徴やビジネス利用上の強みを記入してください。" className={`${inputCls} resize-none`} />
        </Field>
        <Field label="タグ">
          <div className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
              placeholder="完全個室、接待最適..."
              className={inputCls}
            />
            <button type="button" onClick={addTag} className="px-4 py-2.5 bg-indigo-500 text-white rounded-xl text-sm hover:bg-indigo-400 transition-colors cursor-pointer">
              追加
            </button>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {form.tags.map((tag) => (
              <span key={tag} className="flex items-center gap-1 text-xs bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-1 rounded-full">
                {tag}
                <button type="button" onClick={() => removeTag(tag)} className="ml-0.5 hover:text-red-500 cursor-pointer">×</button>
              </span>
            ))}
          </div>
        </Field>

        <Field label="推奨利用シーン">
          <div className="flex gap-2">
            <input
              type="text"
              value={sceneInput}
              onChange={(e) => setSceneInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addScene())}
              placeholder="役員接待、海外VIP接待..."
              className={inputCls}
            />
            <button type="button" onClick={addScene} className="px-4 py-2.5 bg-indigo-500 text-white rounded-xl text-sm hover:bg-indigo-400 transition-colors cursor-pointer">
              追加
            </button>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {form.recommendedFor.map((s) => (
              <span key={s} className="flex items-center gap-1 text-xs bg-emerald-50 text-emerald-700 border border-emerald-100 px-2.5 py-1 rounded-full">
                {s}
                <button type="button" onClick={() => removeScene(s)} className="ml-0.5 hover:text-red-500 cursor-pointer">×</button>
              </span>
            ))}
          </div>
        </Field>
        <Field label="メイン画像 URL">
          <input type="url" value={form.imageUrl} onChange={(e) => update('imageUrl', e.target.value)} placeholder="https://example.com/image.jpg" className={inputCls} />
        </Field>
        {form.imageUrl && (
          <div className="mt-2 rounded-xl overflow-hidden h-40 bg-slate-100">
            <img src={form.imageUrl} alt="preview" className="w-full h-full object-cover" />
          </div>
        )}
      </Section>
      <Section title="初期情報" icon={FileText}>
        <p className="text-sm text-slate-500">
          外部口コミの転載ではなく、会食の観点で運営がまとめた要約と出典を入力してください。
          {!existingInitialInfo && '入力は任意です。入力する場合は3項目すべてを入れてください。'}
        </p>
        {row && <p className="text-sm text-slate-500">公開口コミ {row.publishedReviewCount} 件 ／ {initialInfoVisibility(row)}</p>}
        <Field label="初期情報の要約">
          <textarea
            rows={4}
            value={initialInfo.summary}
            onChange={(e) => setInitialInfo((prev) => ({ ...prev, summary: e.target.value }))}
            placeholder="個室の条件、予算感、会食で使いやすい点や注意点を、運営の言葉でまとめてください。"
            className={`${inputCls} resize-none`}
          />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="初期情報の出典">
            <input
              type="text"
              value={initialInfo.source_service}
              onChange={(e) => setInitialInfo((prev) => ({ ...prev, source_service: e.target.value }))}
              placeholder="公式サイト（example.com）"
              className={inputCls}
            />
          </Field>
          <Field label="初期情報の確認日">
            <input
              type="date"
              value={initialInfo.source_checked_on}
              onChange={(e) => setInitialInfo((prev) => ({ ...prev, source_checked_on: e.target.value }))}
              className={inputCls}
            />
          </Field>
        </div>
      </Section>
    </form>
  );
}
