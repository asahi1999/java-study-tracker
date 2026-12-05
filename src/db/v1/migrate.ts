// v1 からの移行（設計書 3-3、F-DATA-1、N-DATA-3）。起動時に呼ぶ。
// v1 の DB は読むだけ。v2 には1つのトランザクションで、旧記録・テーマ・移行の状態を書く。
// 失敗したら status: 'failed' を書き、次の起動で読み直す（アプリは止めない）。
// 設定から読み直す（force）ときの失敗は書かない。ファイルから読み込んだ旧記録は、自動の読み直しで上書きしない
import { v2db } from '@/db/v2/database';
import { getMeta } from '@/db/v2/meta';
import { DEFAULT_SETTINGS } from '@/db/v2/settings';
import type { MetaMigration, MetaSettings } from '@/db/v2/types';
import { v1ToV2 } from '@/domain/migration/v1ToV2';

import { readV1Database, v1Exists, type V1Tables } from './v1Database';
import { errorMessage } from './v1Export';
import { parseV1Data } from './v1Schema';

export type MigrationOutcome =
  | { kind: 'skipped' }
  | { kind: 'not-found' }
  | { kind: 'migrated'; hasLegacy: boolean; totalMinutes: number; valid: boolean }
  | { kind: 'failed'; error: string };

export type MigrateOptions = {
  /** 済んでいても読み直す（設定の「v1 のデータから読み直す」） */
  force?: boolean;
  /** テスト用の差し替え */
  exists?: () => Promise<boolean>;
  read?: () => Promise<V1Tables>;
};

/** v1 の表 → v1 のエクスポートの data と同じ形 */
export function tablesToData(t: V1Tables) {
  return {
    months: t.months,
    steps: t.steps,
    weeks: t.weeks,
    skills: t.skills,
    logs: t.logs,
    badges: t.badges,
    settings: t.settings,
  };
}

export async function migrateFromV1(
  now: string,
  { force = false, exists = v1Exists, read = readV1Database }: MigrateOptions = {},
): Promise<MigrationOutcome> {
  if (!force) {
    const current = await getMeta('migration');
    if (current?.status === 'done' || current?.status === 'not-found') return { kind: 'skipped' };
  }
  try {
    if (!(await exists())) {
      const row: MetaMigration = {
        key: 'migration',
        status: 'not-found',
        at: now,
        error: null,
        hasLegacy: false,
      };
      await v2db.meta.put(row);
      return { kind: 'not-found' };
    }
    const tables = await read();
    const result = v1ToV2(parseV1Data(tablesToData(tables)), now, 'indexeddb');
    return await v2db.transaction('rw', v2db.meta, v2db.legacy, async () => {
      // StrictMode などで2回同時に走ったとき、あとのほうは何もしない（トーストも1回だけ）
      const current = await getMeta('migration');
      if (!force && current?.status === 'done') return { kind: 'skipped' } as const;
      // 自動の読み直しでは、ファイルから読み込んだ旧記録（別のブラウザの v1 のこともある）を上書きしない（M-3）
      const existing = await v2db.legacy.get('v1');
      if (!force && existing?.source === 'json') {
        const done: MetaMigration = {
          key: 'migration',
          status: 'done',
          at: now,
          error: null,
          hasLegacy: true,
        };
        await v2db.meta.put(done);
        return { kind: 'skipped' } as const;
      }
      await v2db.legacy.put(result.legacy);
      // テーマは v2 の設定がまだ無いときだけ引き継ぐ（v2 で選んだものを上書きしない）
      if (!(await v2db.meta.get('settings')) && result.theme) {
        const settings: MetaSettings = { ...DEFAULT_SETTINGS, theme: result.theme };
        await v2db.meta.put(settings);
      }
      const done: MetaMigration = {
        key: 'migration',
        status: 'done',
        at: now,
        error: null,
        hasLegacy: result.hasLegacy,
      };
      await v2db.meta.put(done);
      return {
        kind: 'migrated',
        hasLegacy: result.hasLegacy,
        totalMinutes: result.legacy.summary.totalMinutes,
        valid: result.legacy.valid,
      } as const;
    });
  } catch (e) {
    const error = errorMessage(e);
    // 設定の「v1 のデータから読み直す」の失敗は、結果を画面に出すだけ（済んだ移行を failed にしない。L-6）
    if (force) return { kind: 'failed', error };
    try {
      const failed: MetaMigration = {
        key: 'migration',
        status: 'failed',
        at: now,
        error,
        hasLegacy: false,
      };
      await v2db.meta.put(failed);
    } catch {
      // v2 にも書けないときは、次の起動でもう一度試す
    }
    return { kind: 'failed', error };
  }
}
