// 技カード（銅）の記録（設計書 9-3）。過去のクリアからも埋める
import type { Concept, StepSummary } from '@/content/schema';
import { missingBronze } from '@/domain/progress/cards';
import { levelOf, totalPoints } from '@/domain/progress/level';

import { v2db } from './database';
import type { TechCard } from './types';

/** まだ無い銅のカードを書く。書いたカードを返す（クリアの表示に「手に入れた技カード」を出すため） */
export async function syncBronzeCards(steps: StepSummary[]): Promise<TechCard[]> {
  return v2db.transaction('rw', v2db.cards, v2db.progress, async () => {
    const [progress, cards] = await Promise.all([v2db.progress.toArray(), v2db.cards.toArray()]);
    const added = missingBronze(steps, progress, cards);
    if (added.length > 0) await v2db.cards.bulkPut(added);
    return added;
  });
}

export type ClearRewards = {
  /** レベルが上がったときだけ（05-visual-design.md 7-9「Lv 7 → 8」） */
  levelUp: { from: number; to: number } | null;
  /** このクリアで手に入れた技カード */
  cards: Concept[];
};

/**
 * クリアを記録したあとに呼ぶ。初めてのクリア（firstClear）なら、そのステップの点を引いた合計と比べて
 * レベルが上がったかを返す。技カードの銅も書く
 */
export async function rewardsAfterClear(
  steps: StepSummary[],
  concepts: Concept[],
  stepId: string,
  firstClear: boolean,
): Promise<ClearRewards> {
  const added = await syncBronzeCards(steps);
  let levelUp: ClearRewards['levelUp'] = null;
  if (firstClear) {
    const progress = await v2db.progress.toArray();
    const total = totalPoints(progress);
    const gained = progress.find((p) => p.stepId === stepId)?.points ?? 0;
    const from = levelOf(total - gained);
    const to = levelOf(total);
    if (to > from) levelUp = { from, to };
  }
  const byId = new Map(concepts.map((c) => [c.id, c]));
  return {
    levelUp,
    cards: added.map((c) => byId.get(c.conceptId)).filter((c): c is Concept => c !== undefined),
  };
}
