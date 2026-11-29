// 設計書 12-2 の 3: v1 のデータを入れた状態で起動 → 旧記録に v1 のメモが出る。
// 設定の「v1 のデータを JSON で書き出す」で、v1 と同じ形のファイルが保存される
import { type Download, expect, test } from '@playwright/test';

import withRecords from '../fixtures/v1/with-records.json' with { type: 'json' };

const fixture = withRecords as unknown as { data: Record<string, unknown> };

/** 保存されたファイルの中身（Node の型を使わずに読む） */
async function downloadedText(download: Download): Promise<string> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk as Uint8Array);
  const bytes = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.length;
  }
  return new TextDecoder().decode(bytes);
}

test('3. v1 のデータがあるブラウザで起動 → 旧記録にメモ → v1 のデータを JSON で書き出す', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  // アプリを起動する前に、同じオリジンで v1 の DB を作る（v1 は Dexie の version(1)＝IndexedDB の版 10）
  await page.goto('./favicon.svg');
  await page.evaluate(async (data) => {
    const stores: Record<string, string[]> = {
      months: ['order'],
      steps: ['order'],
      weeks: ['order', 'monthId', 'stepId', 'status'],
      skills: ['weekId', 'order'],
      logs: ['date', 'weekId'],
      badges: [],
      settings: [],
    };
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('java-study-tracker', 10);
      req.onupgradeneeded = () => {
        for (const [name, indexes] of Object.entries(stores)) {
          const store = req.result.createObjectStore(name, { keyPath: 'id' });
          for (const index of indexes) store.createIndex(index, index);
        }
      };
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(Object.keys(stores), 'readwrite');
        for (const name of Object.keys(stores)) {
          const rows = name === 'settings' ? [data.settings] : (data[name] as unknown[]);
          for (const row of rows) tx.objectStore(name).put(row);
        }
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
    });
  }, fixture.data);

  await page.goto('./');
  await expect(page.getByText(/v1 の学習記録 3時間15分を『旧記録』に引き継ぎました/)).toBeVisible();

  await page
    .getByRole('navigation', { name: 'メイン' })
    .getByRole('link', { name: '記録' })
    .click();
  await page.getByRole('tab', { name: '旧記録（v1）' }).click();
  await expect(page.getByRole('heading', { name: 'ふりかえり' })).toBeVisible();
  await expect(page.getByText('途中まで。配列の for が分かってきた')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'https://github.com/asahi-example/number-game' }),
  ).toBeVisible();

  await page
    .getByRole('navigation', { name: 'メイン' })
    .getByRole('link', { name: '設定' })
    .click();
  const button = page.getByRole('button', { name: 'v1 のデータを JSON で書き出す' });
  await expect(button).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  expect(download.suggestedFilename()).toMatch(/^java-study-tracker-v1-\d{4}-\d{2}-\d{2}\.json$/);
  const file = JSON.parse(await downloadedText(download));
  expect(file).toMatchObject({ app: 'java-study-tracker', schemaVersion: 1 });
  const byId = (rows: { id: string }[]) => [...rows].sort((a, b) => a.id.localeCompare(b.id));
  for (const name of ['months', 'steps', 'weeks', 'skills', 'logs', 'badges']) {
    expect(byId(file.data[name])).toEqual(byId(fixture.data[name] as { id: string }[]));
  }
  expect(file.data.settings).toEqual(fixture.data.settings);

  expect(errors).toEqual([]);
});
