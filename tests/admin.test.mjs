import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { build } from 'vite';

const browserPath = [
  process.env.ADMIN_TEST_CHROMIUM,
  chromium.executablePath(),
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
].find((path) => path && existsSync(path));

test('admin list, filters, confirmed status changes and editor navigation', {
  skip: !browserPath && 'Install Chromium with npx playwright-core install chromium or set ADMIN_TEST_CHROMIUM.',
  timeout: 60_000,
}, async (t) => {
  // Ignore project .env files and inherited credentials in this browser session.
  const { output } = await build({
    envFile: false,
    envPrefix: 'ADMIN_TEST_ONLY_',
    logLevel: 'silent',
    build: { write: false },
  });
  const assets = new Map(output.map((file) => [file.fileName, file]));
  const browser = await chromium.launch({ executablePath: browserPath });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8000);
  const appUrl = 'https://admin.test/';
  const contentTypes = { html: 'text/html', css: 'text/css', js: 'text/javascript' };
  await page.route('**/*', (route) => {
    if (!route.request().url().startsWith(appUrl)) return route.abort();
    const path = new URL(route.request().url()).pathname.slice(1) || 'index.html';
    const file = assets.get(path);
    if (!file) return route.fulfill({ status: 404 });
    return route.fulfill({
      contentType: contentTypes[path.split('.').at(-1)],
      body: file.type === 'chunk' ? file.code : file.source,
    });
  });

  await page.goto(`${appUrl}#/admin`);
  const table = page.getByRole('table', { name: '店舗一覧' });
  await table.waitFor();
  const allRows = table.locator('tbody tr');
  assert.equal(await allRows.count(), 6);

  const first = allRows.first();
  const restaurantName = await first.getByRole('rowheader').innerText();
  const restaurantArea = await first.getByRole('cell').first().innerText();
  const search = page.getByRole('searchbox', { name: '店名で検索' });
  const status = page.getByLabel('状態', { exact: true });
  const area = page.getByLabel('エリア', { exact: true });

  await area.selectOption(restaurantArea);
  const matchingAreas = await allRows.locator('td:first-of-type').allTextContents();
  assert.ok(matchingAreas.length > 0 && matchingAreas.every((value) => value === restaurantArea));
  await search.fill(restaurantName);
  assert.equal(await allRows.count(), 1);
  await status.selectOption('draft');
  await page.getByText('該当する店舗はありません。').waitFor();
  await status.selectOption('published');

  const row = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: restaurantName, exact: true }) });
  const unpublish = row.getByRole('button', { name: '下書きにする' });
  page.once('dialog', (dialog) => dialog.dismiss());
  await unpublish.click();
  assert.equal(await row.getByRole('cell', { name: '公開中', exact: true }).count(), 1);

  page.once('dialog', (dialog) => dialog.accept());
  await unpublish.click();
  await page.getByText('該当する店舗はありません。').waitFor();
  await status.selectOption('draft');
  await row.getByRole('cell', { name: '下書き', exact: true }).waitFor();

  await row.getByRole('button', { name: `${restaurantName}を編集` }).click();
  await page.getByRole('heading', { name: `${restaurantName}の編集` }).waitFor();
  assert.equal(await page.getByLabel('店舗名（日本語）').inputValue(), restaurantName);
  await page.getByText('状態：下書き', { exact: true }).waitFor();
  await page.getByLabel('初期情報の要約').fill('検証用の要約');
  await page.getByLabel('初期情報の出典').fill('検証用サービス');
  await page.getByLabel('初期情報の確認日').fill('2026-11-29');
  await page.getByRole('button', { name: '下書きとして保存' }).click();
  await page.getByText('店舗情報を保存しました。').waitFor();
  await page.getByRole('button', { name: '一覧に戻る' }).click();
  await row.getByRole('cell', { name: '非表示', exact: true }).waitFor();

  await page.reload();
  await table.waitFor();
  await row.getByRole('cell', { name: '下書き', exact: true }).waitFor();
  page.once('dialog', (dialog) => dialog.accept());
  await row.getByRole('button', { name: '公開する' }).click();
  await row.getByRole('cell', { name: '公開中', exact: true }).waitFor();
  // The first sample has three published example reviews.
  await row.getByRole('cell', { name: '3 件', exact: true }).waitFor();
  await row.getByRole('cell', { name: '非表示', exact: true }).waitFor();

  await page.getByRole('button', { name: '新規登録' }).click();
  await page.getByRole('button', { name: '下書きとして保存' }).click();
  assert.match(await page.getByRole('alert').first().innerText(), /店舗名（日本語）.*エリア.*住所/);
  await page.getByLabel('店舗名（日本語）').fill(restaurantName);
  await page.getByText('同名の店舗が既に登録されています。保存前に確認してください。').waitFor();
  await page.getByLabel('店舗名（日本語）').fill('クイック追加テスト');
  await page.getByLabel('地方').selectOption('東海');
  const areaInput = page.getByLabel('エリア', { exact: true });
  assert.ok(await areaInput.evaluate((input) => input.list?.options.length > 0));
  await areaInput.fill('名駅');
  await page.getByLabel('住所').fill('愛知県名古屋市中村区名駅1-1-1');
  await page.getByLabel('最寄り駅').fill('名古屋駅');
  const priceInput = page.getByLabel('価格帯（表示用）');
  assert.ok(await priceInput.evaluate((input) => input.list?.options.length > 0));
  await priceInput.fill('¥10,000〜¥25,000');
  await page.getByLabel('公式URL').fill('https://example.com/');
  await page.getByLabel('初期情報の要約').fill('会食の観点でまとめた運営の要約です。');
  await page.getByLabel('初期情報の出典').fill('公式サイト（example.com）');
  await page.getByLabel('初期情報の確認日').fill('2026-12-12');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: '公開として保存' }).click();
  await page.getByText('店舗情報を保存しました。').waitFor();
  await page.getByRole('button', { name: '一覧に戻る' }).click();
  await table.waitFor();
  const quickRow = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'クイック追加テスト', exact: true }) });
  await quickRow.getByRole('cell', { name: '表示中', exact: true }).waitFor();

  await page.getByRole('button', { name: '口コミ審査' }).click();
  await page.getByText('口コミ審査は準備中です。').waitFor();
  await page.getByRole('button', { name: '店舗一覧' }).click();
  await table.waitFor();
});
