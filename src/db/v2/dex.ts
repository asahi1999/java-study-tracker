// エラー図鑑の記録（設計書 9-4）。発見と捕獲を dex に書く（図鑑の画面とトーストはフェーズ4b）
import type { StepSummary } from '@/content/schema';
import { captures, type DexChange, discoveries } from '@/domain/progress/dex';

import { v2db } from './database';

export type DexRecordInput = {
  /** 判定の結果に当たった図鑑の項目（dexHitsOf の結果） */
  hits: { id: string; line: number | null }[];
  /** 実行したコード（抜粋に使う） */
  code: string;
  /** 全部の松明がともったか（捕獲の判定） */
  cleared: boolean;
  /** このステップで最後に出たエラーの行（画面を開いている間に覚えたもの。捕獲の抜粋に使う） */
  lastLines?: Map<string, number | null>;
};

/**
 * 実行の記録（recordAttempt）のあとに呼ぶ。まだ図鑑に無いエラーは発見に、クリアしたときは、
 * このステップで出たことのある（attempts の errorIds にある）まだ捕獲していないエラーを捕獲にする
 */
export async function recordDex(
  step: Pick<StepSummary, 'id'>,
  input: DexRecordInput,
  now: string,
): Promise<DexChange[]> {
  return v2db.transaction('rw', v2db.dex, v2db.attempts, async () => {
    const existing = await v2db.dex.toArray();
    const changes = discoveries(existing, input.hits, step.id, input.code, now);
    for (const c of changes) await v2db.dex.put(c.put);
    if (input.cleared) {
      const attempts = await v2db.attempts.where('stepId').equals(step.id).toArray();
      const seen = new Set(attempts.flatMap((a) => a.errorIds));
      const all = await v2db.dex.toArray();
      const caught = captures(all, seen, step.id, input.code, now, input.lastLines);
      for (const c of caught) await v2db.dex.put(c.put);
      changes.push(...caught);
    }
    return changes;
  });
}
