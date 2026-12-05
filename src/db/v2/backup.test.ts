// エクスポート・インポート（設計書 3-3・14章）
import { describe, expect, it } from 'vitest';

import { migrateFromV1 } from '@/db/v1/migrate';

import invalid from '../../../tests/fixtures/v1/invalid.json';
import withRecords from '../../../tests/fixtures/v1/with-records.json';
import { createV1Database } from '../../../tests/v1Db';
import { applyImport, exportV2, prepareImport } from './backup';
import { v2db } from './database';
import { getMeta } from './meta';
import { emptyProgress, recordAttempt } from './progress';
import type { MetaMigration } from './types';

const NOW = new Date('2026-12-01T10:00:00.000Z');
const FILL = { id: 'ch00.a', chapter: 0, type: 'fill' as const, rev: 1 };
const blob = (value: unknown) =>
  new Blob([typeof value === 'string' ? value : JSON.stringify(value)]);

async function prepare(value: unknown) {
  const r = await prepareImport(blob(value));
  if (!r.ok) throw new Error(r.errors.join('\n'));
  return r.value;
}

describe('エクスポート（v2 形式）', () => {
  it('全部の表を1つの JSON にし、そのまま読み戻せる', async () => {
    await recordAttempt(
      FILL,
      { result: 'pass', passed: 1, total: 1, where: 'browser', durationMs: 1 },
      NOW.toISOString(),
    );
    const { fileName, text } = await exportV2(NOW, '2026.12.01-1');
    expect(fileName).toMatch(/^java-study-tracker-v2-\d{4}-\d{2}-\d{2}\.json$/);
    const file = JSON.parse(text);
    expect(file).toMatchObject({
      app: 'java-study-tracker',
      schemaVersion: 2,
      contentVersion: '2026.12.01-1',
    });
    expect(Object.keys(file.data)).toHaveLength(12);

    const prepared = await prepare(text);
    expect(prepared).toMatchObject({ kind: 'v2', summary: { cleared: 1, attempts: 1 } });
    await v2db.progress.clear();
    await applyImport(prepared, NOW.toISOString());
    expect((await v2db.progress.get('ch00.a'))?.status).toBe('cleared');
  });
});

describe('インポート', () => {
  it('v2: 全部置き換える。ファイルの旧記録が空なら、今の旧記録と移行の状態を残す', async () => {
    await createV1Database(withRecords);
    await migrateFromV1(NOW.toISOString());
    await v2db.progress.put({ ...emptyProgress({ id: 'ch00.old', chapter: 0, type: 'fill' }) });
    const legacyBefore = await v2db.legacy.get('v1');

    // 開発サーバーで作ったファイル（旧記録なし、移行は not-found）
    const devFile = {
      app: 'java-study-tracker',
      schemaVersion: 2,
      exportedAt: NOW.toISOString(),
      contentVersion: 'x',
      data: {
        meta: [{ key: 'migration', status: 'not-found', at: 't', error: null, hasLegacy: false }],
        progress: [{ ...emptyProgress({ id: 'ch00.new', chapter: 0, type: 'fill' }) }],
        attempts: [],
        drafts: [],
        sessions: [],
        dex: [],
        cards: [],
        reviews: [],
        restWeeks: [],
        chests: [],
        notes: [],
        legacy: [],
      },
    };
    await applyImport(await prepare(devFile), NOW.toISOString());
    expect((await v2db.progress.toArray()).map((p) => p.stepId)).toEqual(['ch00.new']);
    expect(await v2db.legacy.get('v1')).toEqual(legacyBefore);
    expect(await getMeta('migration')).toMatchObject({ status: 'done', hasLegacy: true });
  });

  it('v2: 今の移行の状態が無ければ、ファイルの状態も入れない（次の起動で v1 を読む）', async () => {
    const file = JSON.parse((await exportV2(NOW, 'x')).text);
    file.data.meta.push({
      key: 'migration',
      status: 'not-found',
      at: 't',
      error: null,
      hasLegacy: false,
    });
    await applyImport(await prepare(file), NOW.toISOString());
    expect(await getMeta('migration')).toBeUndefined();
  });

  it('v1 形式: 旧記録だけ上書きし、今の進み具合は消さない', async () => {
    await recordAttempt(
      FILL,
      { result: 'pass', passed: 1, total: 1, where: 'browser', durationMs: 1 },
      NOW.toISOString(),
    );
    const prepared = await prepare(withRecords);
    expect(prepared).toMatchObject({ kind: 'v1', summary: { logCount: 3, totalMinutes: 195 } });
    await applyImport(prepared, NOW.toISOString());
    expect(await v2db.legacy.get('v1')).toMatchObject({ source: 'json', valid: true });
    expect((await v2db.progress.get('ch00.a'))?.status).toBe('cleared');
  });

  it('v1 形式で検査を通らないものは raw として入れる', async () => {
    await applyImport(await prepare(invalid), NOW.toISOString());
    expect(await v2db.legacy.get('v1')).toMatchObject({ valid: false, data: null });
  });

  it('壊れたもの・別のアプリ・新しい版・20MB 超は読まず、何も変えない', async () => {
    const errorsOf = async (b: Blob) => {
      const r = await prepareImport(b);
      return r.ok ? [] : r.errors;
    };
    expect(await errorsOf(blob('{'))).toEqual([
      expect.stringContaining('JSON として読み込めません'),
    ]);
    expect(await errorsOf(blob({ app: 'other' }))).toEqual([
      expect.stringContaining('エクスポートしたファイルではありません'),
    ]);
    expect(await errorsOf(blob({ app: 'java-study-tracker', schemaVersion: 3 }))).toEqual([
      expect.stringContaining('新しい版'),
    ]);
    const bad = JSON.parse((await exportV2(NOW, 'x')).text);
    bad.data.progress = [{ stepId: 1 }];
    expect((await errorsOf(blob(bad)))[0]).toMatch(/^data\.progress\[0\]\.stepId：/);
    const big = { size: 20 * 1024 * 1024 + 1, text: async () => '' } as unknown as Blob;
    expect(await errorsOf(big)).toEqual(['20MB を超えるファイルは読み込めません。']);
  });

  it('v1 形式で data が null・配列なら読まない（コードレビュー 2〜4a L-3）', async () => {
    for (const data of [null, []]) {
      const r = await prepareImport(blob({ app: 'java-study-tracker', schemaVersion: 1, data }));
      expect(r.ok).toBe(false);
    }
  });

  it('v2 で主キーが重なっていたら、書く前に落とす（L-4）', async () => {
    const file = JSON.parse((await exportV2(NOW, 'x')).text);
    file.data.progress = [emptyProgress(FILL), emptyProgress(FILL)];
    const r = await prepareImport(blob(file));
    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(r.errors[0]).toMatch(/^data\.progress\[1\]\.stepId：同じ値（ch00\.a）が2つあります/);
  });

  it('v1 のファイルを読み込んだら移行は済み。失敗の帯は消え、自動の読み直しで上書きしない（M-3）', async () => {
    await createV1Database(withRecords);
    await migrateFromV1(NOW.toISOString(), { read: () => Promise.reject(new Error('開けない')) });
    expect(await getMeta('migration')).toMatchObject({ status: 'failed' });
    await applyImport(await prepare(withRecords), NOW.toISOString());
    expect(await getMeta('migration')).toMatchObject({ status: 'done', hasLegacy: true });
    // 状態が失敗のままでも（古い版で読み込んだなど）、自動の読み直しはファイルの旧記録を上書きしない
    const failed: MetaMigration = {
      key: 'migration',
      status: 'failed',
      at: '',
      error: 'x',
      hasLegacy: false,
    };
    await v2db.meta.put(failed);
    expect(await migrateFromV1(NOW.toISOString())).toEqual({ kind: 'skipped' });
    expect(await v2db.legacy.get('v1')).toMatchObject({ source: 'json' });
    // 設定から読み直す（force）なら、このブラウザの v1 で置き換える
    expect(await migrateFromV1(NOW.toISOString(), { force: true })).toMatchObject({
      kind: 'migrated',
    });
    expect(await v2db.legacy.get('v1')).toMatchObject({ source: 'indexeddb' });
  });
});
