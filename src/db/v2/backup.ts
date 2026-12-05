// エクスポート・インポート（設計書 3-3、F-DATA-2、N-DATA-4）
import { parseV1Data } from '@/db/v1/v1Schema';
import {
  createV2Backup,
  MAX_IMPORT_BYTES,
  parseBackupText,
  summarizeV2,
  V2_TABLE_NAMES,
  type V2BackupFile,
  type V2Summary,
  type V2Tables,
} from '@/domain/backup/v2Backup';
import { summarizeLegacy, v1ToV2 } from '@/domain/migration/v1ToV2';
import type { V1ReadResult } from '@/domain/migration/v1Types';
import { todayString } from '@/lib/date';

import { v2db } from './database';
import type { Legacy, MetaMigration } from './types';

/** 全部の表（v1 の旧記録を含む）を1つの JSON にする */
export async function exportV2(
  now: Date,
  contentVersion: string,
): Promise<{ fileName: string; text: string }> {
  const tables = v2db.tables;
  const data = await v2db.transaction('r', tables, async () => {
    const entries = await Promise.all(
      V2_TABLE_NAMES.map(async (name) => [name, await v2db.table(name).toArray()] as const),
    );
    return Object.fromEntries(entries) as V2Tables;
  });
  const file = createV2Backup(data, { exportedAt: now.toISOString(), contentVersion });
  return {
    fileName: `java-study-tracker-v2-${todayString(now)}.json`,
    text: JSON.stringify(file, null, 2),
  };
}

export type PreparedImport =
  | { kind: 'v2'; file: V2BackupFile; summary: V2Summary }
  | { kind: 'v1'; read: V1ReadResult; summary: Legacy['summary'] };

export type PrepareResult = { ok: true; value: PreparedImport } | { ok: false; errors: string[] };

/** ファイルを読んで確かめる（まだ何も書かない） */
export async function prepareImport(file: Blob): Promise<PrepareResult> {
  if (file.size > MAX_IMPORT_BYTES) {
    return { ok: false, errors: ['20MB を超えるファイルは読み込めません。'] };
  }
  const parsed = parseBackupText(await file.text());
  if (!parsed.ok) return parsed;
  if (parsed.schemaVersion === 2) {
    return {
      ok: true,
      value: { kind: 'v2', file: parsed.file, summary: summarizeV2(parsed.file) },
    };
  }
  // v1 形式（v1 のエクスポートか、F-DATA-4 の書き出し）。v1 の検査を通らなくても、読めた分を旧記録に入れる
  const read = parseV1Data(parsed.json.data);
  return {
    ok: true,
    value: {
      kind: 'v1',
      read,
      summary: summarizeLegacy(read.valid ? read.data : read.raw),
    },
  };
}

/**
 * 書き込む（1つのトランザクション）
 * - v2: 全表を消して書く。ただしファイルの旧記録が空なら、今の旧記録と移行の状態は残す
 *   （開発サーバーの記録を本番に移すとき、本番で移した v1 の旧記録を消さないため）
 * - v1: 旧記録だけ上書きする（今の進み具合は消さない）
 */
export async function applyImport(prepared: PreparedImport, now: string): Promise<void> {
  if (prepared.kind === 'v1') {
    const { legacy, hasLegacy } = v1ToV2(prepared.read, now, 'json');
    // 移行を済んだことにする（失敗の帯を消し、次の起動の自動の読み直しで上書きしない。コードレビュー 2〜4a M-3）
    const migration: MetaMigration = {
      key: 'migration',
      status: 'done',
      at: now,
      error: null,
      hasLegacy,
    };
    await v2db.transaction('rw', v2db.legacy, v2db.meta, async () => {
      await v2db.legacy.put(legacy);
      await v2db.meta.put(migration);
    });
    return;
  }
  const { data } = prepared.file;
  await v2db.transaction('rw', v2db.tables, async () => {
    const keepLegacy = data.legacy.length === 0;
    const currentLegacy = keepLegacy ? await v2db.legacy.toArray() : [];
    const currentMigration = keepLegacy ? await v2db.meta.get('migration') : undefined;
    await Promise.all(v2db.tables.map((t) => t.clear()));
    for (const name of V2_TABLE_NAMES) {
      const rows = data[name] as unknown[];
      if (rows.length > 0) await v2db.table(name).bulkAdd(rows);
    }
    if (keepLegacy) {
      if (currentLegacy.length > 0) await v2db.legacy.bulkPut(currentLegacy);
      // 今の移行の状態を残す。無ければファイルのものも消して、次の起動で v1 を読み直させる
      if (currentMigration) await v2db.meta.put(currentMigration);
      else await v2db.meta.delete('migration');
    }
  });
}
