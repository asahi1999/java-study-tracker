// テスト用: v1 の DB（java-study-tracker）を、v1 と同じスキーマで作って fixture を入れる（設計書 14章）
import Dexie from 'dexie';

import invalid from './fixtures/v1/invalid.json';
import seedOnly from './fixtures/v1/seed-only.json';
import withRecords from './fixtures/v1/with-records.json';

export const V1_FIXTURES = { seedOnly, withRecords, invalid } as const;
export type V1Fixture = (typeof V1_FIXTURES)[keyof typeof V1_FIXTURES];

/** v1 の src/db/database.ts と同じ形 */
export const V1_STORES = {
  months: 'id, order',
  steps: 'id, order',
  weeks: 'id, order, monthId, stepId, status',
  skills: 'id, weekId, order',
  logs: 'id, date, weekId',
  badges: 'id',
  settings: 'id',
};

type FixtureData = {
  months: unknown[];
  steps: unknown[];
  weeks: unknown[];
  skills: unknown[];
  logs: unknown[];
  badges: unknown[];
  settings: unknown;
};

export async function createV1Database(fixture: { data: FixtureData }): Promise<void> {
  const db = new Dexie('java-study-tracker');
  db.version(1).stores(V1_STORES);
  await db.open();
  const d = fixture.data;
  await db.transaction('rw', db.tables, async () => {
    for (const name of ['months', 'steps', 'weeks', 'skills', 'logs', 'badges'] as const) {
      await db.table(name).bulkAdd(d[name]);
    }
    await db.table('settings').add(d.settings);
  });
  db.close();
}

/** v1 の DB の全部の表と版（書き込んでいないことを確かめる） */
export async function snapshotV1(): Promise<{
  version: number;
  tables: Record<string, unknown[]>;
}> {
  const db = new Dexie('java-study-tracker');
  await db.open();
  const tables: Record<string, unknown[]> = {};
  for (const t of db.tables) tables[t.name] = await t.toArray();
  const version = db.verno;
  db.close();
  return { version, tables };
}
