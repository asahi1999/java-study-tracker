// v1 の DB（java-study-tracker）を読むだけ（設計書 3-3、N-DATA-1）。書き込みはしない。
// 消すのは、設定の「v1 のデータを削除する」を確かめてから押したときだけ（後続 F-DATA-3）。
// スキーマを宣言せずに開く（Dexie の「動的に開く」）。宣言して開くと、v1 の DB の形が宣言と違うときに
// Dexie が版を上げて作り直そうとすることがあるため。読むのは読み取りのトランザクションだけ。読んだらすぐ閉じる
import Dexie from 'dexie';

import { V1_DB_NAME } from '@/db/v2/database';

export const V1_TABLES = ['months', 'steps', 'weeks', 'skills', 'logs', 'badges'] as const;

/** v1 の DB の中身（表ごとの行。形は確かめていない） */
export type V1Tables = Record<(typeof V1_TABLES)[number], unknown[]> & {
  /** settings 表の id: 'app' の1件。無ければ null */
  settings: unknown;
};

/** このブラウザに v1 の DB があるか（new Dexie(name).open() は DB を作ってしまうので、先に確かめる） */
export function v1Exists(): Promise<boolean> {
  return Dexie.exists(V1_DB_NAME);
}

/**
 * v1 の DB を、このブラウザから消す（後続 F-DATA-3）。v2 の DB（旧記録を含む）には触らない。
 * ほかのタブで v1 のアプリが開いていると、閉じるまで待つ（Dexie.delete の決まり）
 */
export async function deleteV1Database(): Promise<void> {
  await Dexie.delete(V1_DB_NAME);
}

export async function readV1Database(): Promise<V1Tables> {
  const db = new Dexie(V1_DB_NAME);
  try {
    await db.open();
    const names = new Set(db.tables.map((t) => t.name));
    const present = [...V1_TABLES, 'settings'].filter((n) => names.has(n));
    if (present.length === 0) {
      return { months: [], steps: [], weeks: [], skills: [], logs: [], badges: [], settings: null };
    }
    return await db.transaction('r', present, async () => {
      const read = async (name: string) => (names.has(name) ? db.table(name).toArray() : []);
      const [months, steps, weeks, skills, logs, badges, settingsRows] = await Promise.all([
        ...V1_TABLES.map(read),
        read('settings'),
      ]);
      const settings = settingsRows.find((row) => (row as { id?: unknown }).id === 'app') ?? null;
      return { months, steps, weeks, skills, logs, badges, settings };
    });
  } finally {
    db.close();
  }
}
