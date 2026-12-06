// v1 からの移行（設計書 3-3、F-DATA-1、N-DATA-3）。起動時に呼ぶ。
// v1 の DB は読むだけ。v2 には1つのトランザクションで、旧記録・テーマ・移行の状態を書く。
// 失敗したら status: 'failed' を書き、次の起動で読み直す（アプリは止めない）。
// 設定から読み直す（force）ときの失敗は書かない。ファイルから読み込んだ旧記録は、自動の読み直しで上書きしない
import { v2db } from '@/db/v2/database';
import { getMeta } from '@/db/v2/meta';
import { DEFAULT_SETTINGS } from '@/db/v2/settings';
import type { Legacy, MetaMigration, MetaSettings } from '@/db/v2/types';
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
      // 自動の読み直しでは、ファイルから読み込んだ旧記録（別のブラウザの v1 のこともある）を上書きしない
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
    // 設定の「v1 のデータから読み直す」の失敗は、結果を画面に出すだけ（済んだ移行を failed にしない）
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

/** 旧データ（v1 の DB）を消してよいかの結果 */
export type V1DeleteCheck =
  | { kind: 'ok'; summary: Legacy['summary'] }
  | { kind: 'not-found' }
  | { kind: 'no-legacy' }
  | { kind: 'from-file' }
  | { kind: 'differs' }
  | { kind: 'failed'; error: string };

/**
 * v1 の DB を消してよいか（後続 F-DATA-3）。このブラウザの v1 の中身が、そのまま v2 の旧記録に入っているときだけ ok。
 * - 旧記録が無い・ファイルから読み込んだもの（`source: 'json'`）は、このブラウザの v1 と同じか確かめられないので消さない
 * - v1 をもう一度読んで旧記録に直し、今の旧記録と中身（valid・data・raw）を比べる。
 *   v2 のバックアップで入れた別のブラウザの旧記録や、移行のあとで v1 に増えた記録は、ここで違いになる
 */
export async function checkV1Deletable({
  exists = v1Exists,
  read = readV1Database,
}: Pick<MigrateOptions, 'exists' | 'read'> = {}): Promise<V1DeleteCheck> {
  try {
    // 無い DB を開くと作ってしまうので、先に確かめる
    if (!(await exists())) return { kind: 'not-found' };
    const legacy = await v2db.legacy.get('v1');
    if (!legacy) return { kind: 'no-legacy' };
    if (legacy.source !== 'indexeddb') return { kind: 'from-file' };
    const fresh = v1ToV2(parseV1Data(tablesToData(await read())), legacy.importedAt, 'indexeddb');
    const same =
      fresh.legacy.valid === legacy.valid &&
      sameValue(fresh.legacy.data, legacy.data) &&
      sameValue(fresh.legacy.raw, legacy.raw);
    return same ? { kind: 'ok', summary: fresh.legacy.summary } : { kind: 'differs' };
  } catch (e) {
    return { kind: 'failed', error: errorMessage(e) };
  }
}

/** JSON で表せる値の比べ（オブジェクトのキーの順は見ない。undefined のキーは無いのと同じ） */
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => sameValue(v, b[i]));
  }
  const ra = a as Record<string, unknown>;
  const rb = b as Record<string, unknown>;
  const keys = (r: Record<string, unknown>) => Object.keys(r).filter((k) => r[k] !== undefined);
  const ka = keys(ra);
  const kb = keys(rb);
  return (
    ka.length === kb.length && ka.every((k) => Object.hasOwn(rb, k) && sameValue(ra[k], rb[k]))
  );
}
