import { useEffect, useState } from 'react';
import {
  changeRestaurantStatus, filterRestaurants, initialInfoVisibility, loadAdminRestaurants,
  restaurantFieldOptions, saveAdminRestaurantWithInitialInfo, saveInitialInfo, statusLabels,
  type AdminRestaurant, type InitialInfo, type InitialInfoFields, type RestaurantForm, type Status,
} from '../lib/adminRestaurants';
import { supabase } from '../lib/supabase';
import AdminMembers, { AdminReviews } from './AdminMembers';
import AdminRestaurantForm from './AdminRestaurantForm';

const control = 'rounded-lg border border-slate-300 bg-white px-3 py-2';
const button = `${control} disabled:opacity-50`;
const dateFormat = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo' });

function InitialInfoForm({ info, busy, onSave }: {
  info?: InitialInfo;
  busy: boolean;
  onSave: (fields: Pick<InitialInfo, 'summary' | 'source_service' | 'source_checked_on'>, id?: string) => void;
}) {
  const [missingFields, setMissingFields] = useState<string[]>([]);
  return (
    <form className="space-y-3 border-t border-slate-200 pt-4" onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const fields = {
        summary: String(data.get('summary')).trim(),
        source_service: String(data.get('source_service')).trim(),
        source_checked_on: String(data.get('source_checked_on')),
      };
      const missing = [];
      if (!fields.summary) missing.push('要約');
      if (!fields.source_service) missing.push('出典サービス');
      if (!fields.source_checked_on) missing.push('確認日');
      setMissingFields(missing);
      if (!missing.length) onSave(fields, info?.id);
    }}>
      {missingFields.length > 0 && <p role="alert">入力が必要な項目：{missingFields.join('、')}</p>}
      <label className="grid gap-1">要約
        <textarea name="summary" defaultValue={info?.summary} rows={3} className={control} />
      </label>
      <div className="flex flex-wrap gap-3">
        <label className="grid gap-1">出典サービス
          <input name="source_service" defaultValue={info?.source_service} className={control} />
        </label>
        <label className="grid gap-1">確認日
          <input type="date" name="source_checked_on" defaultValue={info?.source_checked_on} className={control} />
        </label>
      </div>
      <button className={button} disabled={busy}>初期情報を保存</button>
    </form>
  );
}

export default function Admin() {
  const [rows, setRows] = useState<AdminRestaurant[]>();
  const [editor, setEditor] = useState<{ id?: string }>();
  const [section, setSection] = useState<'restaurants' | 'reviews' | 'members'>('restaurants');
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  const [area, setArea] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [pendingInitialInfo, setPendingInitialInfo] = useState<InitialInfoFields>();
  const [useLegacyDraft, setUseLegacyDraft] = useState(!supabase);
  const selected = rows?.find((row) => row.restaurant.id === editor?.id);

  useEffect(() => {
    let active = true;
    loadAdminRestaurants().then((data) => {
      if (active) setRows(data);
    }).catch(() => {
      if (active) setError('店舗一覧を取得できませんでした。');
    });
    return () => { active = false; };
  }, [loadAttempt]);

  function openEditor(next?: { id?: string }) {
    setError('');
    setNotice('');
    setPendingInitialInfo(undefined);
    setEditor(next);
    window.scrollTo({ top: 0 });
  }

  async function runSave(operation: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await operation();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '保存できませんでした。');
    } finally {
      setBusy(false);
    }
  }

  function save(form: RestaurantForm, nextStatus: Status, initialInfo?: InitialInfoFields) {
    if (!rows) return;
    if ((selected?.status ?? 'draft') !== nextStatus &&
        !window.confirm(`「${form.name.trim()}」を${statusLabels[nextStatus]}に切り替えますか？`)) return;
    void runSave(async () => {
      const result = await saveAdminRestaurantWithInitialInfo(
        rows, selected, form, nextStatus, initialInfo, selected?.initialInfo[0]?.id,
      );
      setRows(result.rows);
      setPendingInitialInfo(
        initialInfo && result.warning?.includes('初期情報は保存できませんでした') ? initialInfo : undefined,
      );
      setEditor({ id: result.saved.restaurant.id });
      if (!supabase && !selected) {
        setUseLegacyDraft(false);
        try {
          localStorage.removeItem('executive-dining:listing-draft:v1');
        } catch {
          // The new listing has already been saved.
        }
      }
      setNotice(result.warning ?? '店舗情報を保存しました。');
    });
  }

  return (
    <div className="page-width py-8 space-y-6">
      <h1 className="text-3xl">店舗管理</h1>
      {!supabase && <p className="sample-notice">サンプル環境です。変更はこのブラウザの管理画面に保存されます。</p>}
      <nav aria-label="管理メニュー" className="flex flex-wrap gap-3">
        <button type="button" className={button} aria-pressed={section === 'restaurants'} disabled={busy} onClick={() => { setSection('restaurants'); openEditor(); }}>店舗一覧</button>
        <button type="button" className={button} aria-pressed={section === 'reviews'} disabled={busy} onClick={() => setSection('reviews')}>口コミ審査</button>
        <button type="button" className={button} aria-pressed={section === 'members'} disabled={busy} onClick={() => setSection('members')}>メンバー</button>
      </nav>
      {section === 'reviews' ? <AdminReviews /> : section === 'members' ? <AdminMembers /> : (
        <>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          {notice && <p role="status">{notice}</p>}
          {!rows ? (error ? (
            <button type="button" className={button} onClick={() => { setError(''); setLoadAttempt(loadAttempt + 1); }}>再読み込み</button>
          ) : <p role="status">店舗一覧を読み込み中…</p>) : editor ? (
            <>
              <button type="button" className={button} disabled={busy} onClick={() => openEditor()}>一覧に戻る</button>
              <h2 className="text-xl">{selected ? `${selected.restaurant.name}の編集` : '店舗の新規登録'}</h2>
              <AdminRestaurantForm
                key={editor.id ?? 'new'}
                row={selected}
                local={useLegacyDraft}
                busy={busy}
                areaOptions={restaurantFieldOptions(rows, 'area')}
                priceRangeOptions={restaurantFieldOptions(rows, 'priceRange')}
                existingNames={rows
                  .filter((item) => item.restaurant.id !== selected?.restaurant.id)
                  .map((item) => item.restaurant.name)}
                initialInfoDraft={pendingInitialInfo}
                onSave={save}
              />
              {selected && selected.initialInfo.length > 1 && (
                <section aria-labelledby="initial-info" className="space-y-4 bg-white rounded-2xl border border-slate-200 p-6">
                  <h3 id="initial-info" className="font-semibold">初期情報（追加分）</h3>
                  <p>公開口コミ {selected.publishedReviewCount} 件 ／ {initialInfoVisibility(selected)}</p>
                  {[...selected.initialInfo.slice(1), undefined].map((info) => (
                    <InitialInfoForm key={info?.id ?? 'new'} info={info} busy={busy} onSave={(fields, id) => {
                      void runSave(async () => {
                        setRows(await saveInitialInfo(rows, selected, fields, id));
                        setNotice('初期情報を保存しました。');
                      });
                    }} />
                  ))}
                </section>
              )}
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-end gap-3">
                <label className="grid gap-1">店名で検索
                  <input type="search" className={control} value={name} onChange={(event) => setName(event.target.value)} />
                </label>
                <label className="grid gap-1">状態
                  <select className={control} value={status} onChange={(event) => setStatus(event.target.value)}>
                    <option value="">すべて</option>
                    {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label className="grid gap-1">エリア
                  <select className={control} value={area} onChange={(event) => setArea(event.target.value)}>
                    <option value="">すべて</option>
                    {[...new Set(rows.map(({ restaurant }) => restaurant.area).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ja')).map((value) => <option key={value}>{value}</option>)}
                  </select>
                </label>
                <button type="button" className={button} disabled={busy} onClick={() => openEditor({})}>新規登録</button>
              </div>
              <RestaurantTable rows={filterRestaurants(rows, name, status, area)} busy={busy}
                onEdit={(row) => openEditor({ id: row.restaurant.id })}
                onToggle={(row) => void runSave(async () => {
                  const next = await changeRestaurantStatus(rows, row, (message) => window.confirm(message));
                  if (next !== rows) {
                    setRows(next);
                    setNotice('公開状態を更新しました。');
                  }
                })} />
            </>
          )}
        </>
      )}
    </div>
  );
}

function RestaurantTable({ rows, busy, onEdit, onToggle }: {
  rows: AdminRestaurant[];
  busy: boolean;
  onEdit: (row: AdminRestaurant) => void;
  onToggle: (row: AdminRestaurant) => void;
}) {
  if (!rows.length) return <p role="status">該当する店舗はありません。</p>;
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-sm whitespace-nowrap text-left [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2">
        <caption className="sr-only">店舗一覧</caption>
        <thead className="bg-slate-100">
          <tr>{['店名', 'エリア', 'ジャンル', '状態', '公開口コミ', '初期情報', '更新日', '操作'].map((label) => <th key={label} scope="col">{label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.restaurant.id} className="border-t border-slate-200">
              <th scope="row">{row.restaurant.name}</th>
              <td>{row.restaurant.area}</td>
              <td>{row.restaurant.genre}</td>
              <td>{statusLabels[row.status]}</td>
              <td>{row.publishedReviewCount} 件</td>
              <td>{initialInfoVisibility(row)}</td>
              <td>{row.updatedAt ? dateFormat.format(new Date(row.updatedAt)) : '—'}</td>
              <td className="space-x-2">
                <button type="button" className={button} disabled={busy} onClick={() => onEdit(row)} aria-label={`${row.restaurant.name}を編集`}>編集</button>
                {row.status !== 'withdrawn' && (
                  <button type="button" className={button} disabled={busy} onClick={() => onToggle(row)}>
                    {row.status === 'published' ? '下書きにする' : '公開する'}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
