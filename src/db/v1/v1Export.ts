// v1 のデータを JSON で書き出す（F-DATA-4、設計書 3-3）。v1 の DB を読むだけで、v1 のエクスポートと同じ形にする。
// v1 の検査（Zod）は通さない（壊れたデータでも持ち出せるように）
import { todayString } from '@/lib/date';

import { readV1Database, v1Exists } from './v1Database';
import { V1_APP_ID } from './v1Schema';

export type V1ExportResult =
  | { kind: 'ok'; fileName: string; text: string }
  | { kind: 'not-found' }
  | { kind: 'error'; message: string };

export async function exportV1(now: Date): Promise<V1ExportResult> {
  try {
    if (!(await v1Exists())) return { kind: 'not-found' };
    const tables = await readV1Database();
    const file = {
      app: V1_APP_ID,
      schemaVersion: 1,
      exportedAt: now.toISOString(),
      data: {
        months: tables.months,
        steps: tables.steps,
        weeks: tables.weeks,
        skills: tables.skills,
        logs: tables.logs,
        badges: tables.badges,
        settings: tables.settings,
      },
    };
    return {
      kind: 'ok',
      fileName: `java-study-tracker-v1-${todayString(now)}.json`,
      text: JSON.stringify(file, null, 2),
    };
  } catch (e) {
    return { kind: 'error', message: `v1 の DB を開けませんでした: ${errorMessage(e)}` };
  }
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? `${e.name === 'Error' ? '' : `${e.name}: `}${e.message}` : String(e);
}
