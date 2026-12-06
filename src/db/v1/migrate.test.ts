// v1 からの移行（設計書 3-3・14章）。v1 の DB は fixture（v1 の seed.ts・createBackup で作ったもの）から作る
import { afterEach, describe, expect, it, vi } from 'vitest';

import { v2db } from '@/db/v2/database';
import { getMeta } from '@/db/v2/meta';
import type { MetaSettings } from '@/db/v2/types';
import { readLegacy } from '@/domain/migration/v1ToV2';

import { createV1Database, snapshotV1, V1_FIXTURES } from '../../../tests/v1Db';
import { checkV1Deletable, migrateFromV1, sameValue } from './migrate';
import { exportV1 } from './v1Export';

const NOW = '2026-12-01T10:00:00.000Z';

/** v1 の DB への読み書きのトランザクションの種類を集める（書き込みが無いことを確かめる） */
function watchV1Transactions(): string[] {
  const modes: string[] = [];
  const original = IDBDatabase.prototype.transaction;
  vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(function (
    this: IDBDatabase,
    ...args: Parameters<IDBDatabase['transaction']>
  ) {
    if (this.name === 'java-study-tracker') modes.push(args[1] ?? 'readonly');
    return original.apply(this, args);
  });
  return modes;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('v1 からの移行（F-DATA-1）', () => {
  it('ログ・メモ・バッジがある v1 を読み、旧記録とテーマを移す。v1 には書き込まない', async () => {
    await createV1Database(V1_FIXTURES.withRecords);
    const before = await snapshotV1();
    const modes = watchV1Transactions();

    const outcome = await migrateFromV1(NOW);
    expect(outcome).toEqual({ kind: 'migrated', hasLegacy: true, totalMinutes: 195, valid: true });

    expect(modes.length).toBeGreaterThan(0);
    expect(modes.every((m) => m === 'readonly')).toBe(true);
    vi.restoreAllMocks();
    expect(await snapshotV1()).toEqual(before);

    const legacy = await v2db.legacy.get('v1');
    expect(legacy).toMatchObject({
      source: 'indexeddb',
      valid: true,
      summary: { logCount: 3, totalMinutes: 195, memoCount: 2, badgeCount: 2 },
    });
    expect(await getMeta('migration')).toMatchObject({ status: 'done', hasLegacy: true, at: NOW });
    expect(await getMeta('settings')).toMatchObject({ theme: 'dark', tileSize: 24 });

    // 学習者が書いた文章が読める
    const view = readLegacy(legacy!);
    expect(view.weeks[0].memo).toContain('Scanner で数を読むのに');
    expect(view.weeks[0].repoUrl).toBe('https://github.com/asahi-example/number-game');
    expect(view.logs.map((l) => l.content)).toContain('数当てゲームの判定を書いた');
    expect(view.badges.map((b) => b.name)).toEqual(['はじめの一歩', '初完成']);
  });

  it('済んだら次の起動では何もしない。同時に2回走ってもトーストに当たる結果は1回', async () => {
    await createV1Database(V1_FIXTURES.withRecords);
    const [a, b] = await Promise.all([migrateFromV1(NOW), migrateFromV1(NOW)]);
    expect([a.kind, b.kind].filter((k) => k === 'migrated')).toHaveLength(1);
    expect(await migrateFromV1(NOW)).toEqual({ kind: 'skipped' });
  });

  it('seed だけ（初回起動で入ったロードマップだけ）なら「旧記録なし」', async () => {
    await createV1Database(V1_FIXTURES.seedOnly);
    const outcome = await migrateFromV1(NOW);
    expect(outcome).toMatchObject({ kind: 'migrated', hasLegacy: false, totalMinutes: 0 });
    expect(await getMeta('migration')).toMatchObject({ status: 'done', hasLegacy: false });
  });

  it('v1 の検査を通らないデータは raw に入れ、それでもメモとログは読める', async () => {
    await createV1Database(V1_FIXTURES.invalid);
    const outcome = await migrateFromV1(NOW);
    expect(outcome).toMatchObject({ kind: 'migrated', hasLegacy: true, valid: false });
    const legacy = (await v2db.legacy.get('v1'))!;
    expect(legacy.valid).toBe(false);
    expect(legacy.data).toBeNull();
    expect(legacy.raw).not.toBeNull();
    const view = readLegacy(legacy);
    expect(view.weeks[0].memo).toContain('nextInt');
    expect(view.logs).toHaveLength(3);
    // 分が 0 のログは合計に入れない
    expect(view.totalMinutes).toBe(135);
  });

  it('v1 の DB が無ければ not-found を書き、v1 の DB を作らない', async () => {
    expect(await migrateFromV1(NOW)).toEqual({ kind: 'not-found' });
    expect(await getMeta('migration')).toMatchObject({ status: 'not-found' });
    const names = (await indexedDB.databases()).map((d) => d.name);
    expect(names).not.toContain('java-study-tracker');
    expect(await migrateFromV1(NOW)).toEqual({ kind: 'skipped' });
  });

  it('v1 の DB が開けなければ failed を書き、次の起動で読み直す', async () => {
    await createV1Database(V1_FIXTURES.withRecords);
    const failed = await migrateFromV1(NOW, {
      read: () => Promise.reject(new Error('開けない')),
    });
    expect(failed).toEqual({ kind: 'failed', error: '開けない' });
    expect(await getMeta('migration')).toMatchObject({ status: 'failed', error: '開けない' });
    expect(await v2db.legacy.count()).toBe(0);

    expect(await migrateFromV1(NOW)).toMatchObject({ kind: 'migrated', hasLegacy: true });
  });

  it('設定から読み直す（force）ときの失敗は、済んだ移行を failed にしない', async () => {
    await createV1Database(V1_FIXTURES.withRecords);
    await migrateFromV1(NOW);
    const failed = await migrateFromV1(NOW, {
      force: true,
      read: () => Promise.reject(new Error('開けない')),
    });
    expect(failed).toEqual({ kind: 'failed', error: '開けない' });
    expect(await getMeta('migration')).toMatchObject({ status: 'done' });
  });

  it('テーマは、v2 の設定がまだ無いときだけ引き継ぐ。force で読み直せる', async () => {
    await createV1Database(V1_FIXTURES.withRecords);
    const settings: MetaSettings = { key: 'settings', theme: 'light', tileSize: 32, skins: {} };
    await v2db.meta.put(settings);
    await migrateFromV1(NOW);
    expect(await getMeta('settings')).toMatchObject({ theme: 'light', tileSize: 32 });
    expect(await migrateFromV1('2026-12-02T00:00:00.000Z', { force: true })).toMatchObject({
      kind: 'migrated',
    });
    expect((await v2db.legacy.get('v1'))?.importedAt).toBe('2026-12-02T00:00:00.000Z');
  });
});

describe('v1 のデータを JSON で書き出す（F-DATA-4）', () => {
  it('v1 と同じ形で書き出す。v1 には書き込まない', async () => {
    await createV1Database(V1_FIXTURES.withRecords);
    const before = await snapshotV1();
    const modes = watchV1Transactions();
    const result = await exportV1(new Date(NOW));
    expect(modes.every((m) => m === 'readonly')).toBe(true);
    vi.restoreAllMocks();
    if (result.kind !== 'ok') throw new Error(result.kind);
    expect(result.fileName).toMatch(/^java-study-tracker-v1-\d{4}-\d{2}-\d{2}\.json$/);
    const file = JSON.parse(result.text);
    expect(file).toMatchObject({ app: 'java-study-tracker', schemaVersion: 1, exportedAt: NOW });
    expect(Object.keys(file.data).sort()).toEqual(
      ['badges', 'logs', 'months', 'settings', 'skills', 'steps', 'weeks'].sort(),
    );
    // 中身は v1 の DB のとおり（並びは主キー順）
    const byId = (rows: { id: string }[]) => [...rows].sort((a, b) => a.id.localeCompare(b.id));
    const fixture = V1_FIXTURES.withRecords.data;
    expect(byId(file.data.logs)).toEqual(byId(fixture.logs));
    expect(byId(file.data.weeks)).toEqual(byId(fixture.weeks));
    expect(file.data.settings).toEqual(fixture.settings);
    expect(await snapshotV1()).toEqual(before);
  });

  it('v1 の検査を通らないデータもそのまま書き出す', async () => {
    await createV1Database(V1_FIXTURES.invalid);
    const result = await exportV1(new Date(NOW));
    if (result.kind !== 'ok') throw new Error(result.kind);
    const file = JSON.parse(result.text);
    expect(file.data.logs.find((l: { id: string }) => l.id === 'log-2').minutes).toBe(0);
  });

  it('v1 の DB が無ければ not-found（DB を作らない）', async () => {
    expect(await exportV1(new Date(NOW))).toEqual({ kind: 'not-found' });
    expect((await indexedDB.databases()).map((d) => d.name)).not.toContain('java-study-tracker');
  });
});

describe('旧データを消してよいか（checkV1Deletable、最終レビュー H1）', () => {
  it('移行したばかりなら ok。v1 が無い・旧記録が無い・ファイルからのとき・中身が違うときは消さない', async () => {
    expect(await checkV1Deletable()).toEqual({ kind: 'not-found' });
    expect((await indexedDB.databases()).map((d) => d.name)).not.toContain('java-study-tracker');

    await createV1Database(V1_FIXTURES.invalid);
    expect(await checkV1Deletable()).toEqual({ kind: 'no-legacy' });
    await migrateFromV1(NOW);
    // 検査を通らない v1 でも、そのまま旧記録に入っていれば ok
    expect(await checkV1Deletable()).toMatchObject({ kind: 'ok' });

    const legacy = (await v2db.legacy.get('v1'))!;
    await v2db.legacy.put({ ...legacy, source: 'json' });
    expect(await checkV1Deletable()).toEqual({ kind: 'from-file' });
    await v2db.legacy.put({ ...legacy, raw: { ...(legacy.raw as object), logs: [] } });
    expect(await checkV1Deletable()).toEqual({ kind: 'differs' });
    expect(await checkV1Deletable({ read: () => Promise.reject(new Error('開けない')) })).toEqual({
      kind: 'failed',
      error: '開けない',
    });
  });

  it('sameValue はキーの順を見ない', () => {
    expect(sameValue({ a: 1, b: [1, { c: 'x' }] }, { b: [1, { c: 'x' }], a: 1 })).toBe(true);
    expect(sameValue({ a: 1, b: undefined }, { a: 1 })).toBe(true);
    expect(sameValue({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(sameValue([1, 2], [2, 1])).toBe(false);
    expect(sameValue({ a: null }, { a: {} })).toBe(false);
    expect(sameValue([], {})).toBe(false);
  });
});
