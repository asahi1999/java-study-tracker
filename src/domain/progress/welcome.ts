// おかえりの宝箱（設計書 9-5、F-BACK-1・2）。起動時の順番・宝箱の等級・おみやげ・易しい解き直しを決める
import type { Gift, StepSummary } from '../../content/schema.ts';
import type { Chest, MetaWelcome } from '../../db/v2/types.ts';
import { diffInDays, toDateString } from '../../lib/date.ts';

export type ChestGrade = Chest['grade'];

/** 空いた日数（日単位。端末の時刻） */
export function gapDays(lastActiveAt: string, now: Date): number {
  return diffInDays(toDateString(now), toDateString(new Date(lastActiveAt)));
}

/** 7〜13 日は木、14〜27 日は銀、28 日以上は金。7 日未満は宝箱なし */
export function chestGrade(gap: number): ChestGrade | null {
  if (gap >= 28) return 'gold';
  if (gap >= 14) return 'silver';
  if (gap >= 7) return 'wood';
  return null;
}

/**
 * 起動時: 前回の lastActiveAt から gap を計算し、7 日以上で宝箱がまだ置かれていなければ置く。
 * 置かないときは null（meta.welcome を書かない）。lastActiveAt を今にするのは、このあと（呼ぶ側）
 */
export function welcomeOnBoot(
  current: MetaWelcome | undefined,
  lastActiveAt: string | undefined,
  now: Date,
): MetaWelcome | null {
  if (!lastActiveAt) return null; // 初めての起動
  if (current?.pendingChest) return null; // 開けるまで残す（1回の「おかえり」で1つ）
  const gap = gapDays(lastActiveAt, now);
  const grade = chestGrade(gap);
  if (!grade) return null;
  return {
    key: 'welcome',
    pendingChest: { gapDays: gap, grade },
    pendingReview: true,
    at: now.toISOString(),
  };
}

/** おみやげ: gifts.yaml の並びのうち、まだもらっていない最初のもの。全部もらったら null */
export function nextGift(gifts: Gift[], chests: Pick<Chest, 'gift'>[]): Gift | null {
  const got = new Set(chests.map((c) => c.gift).filter((g): g is string => g !== null));
  return gifts.find((g) => !got.has(g.id)) ?? null;
}

/** もらったおみやげ（設定で選べるもの）。gifts.yaml の順 */
export function ownedGifts(gifts: Gift[], chests: Pick<Chest, 'gift'>[]): Gift[] {
  const got = new Set(chests.map((c) => c.gift));
  return gifts.filter((g) => got.has(g.id));
}

type ClearedLike = { stepId: string; status: string; clearedAt: string | null };

/**
 * 易しい解き直し: クリア済みの easy のステップのうち、最後にクリアした章のもの（その中で一番前にクリアしたもの）。
 * 無ければ直近にクリアした予想問題。どちらも無ければ null
 */
export function reviewStep(steps: StepSummary[], progress: ClearedLike[]): StepSummary | null {
  const byId = new Map(steps.map((s) => [s.id, s]));
  const cleared = progress
    .filter((p) => p.status === 'cleared' && p.clearedAt && byId.has(p.stepId))
    .sort((a, b) => ((a.clearedAt ?? '') < (b.clearedAt ?? '') ? -1 : 1));
  const last = cleared.at(-1);
  if (!last) return null;
  const lastChapter = byId.get(last.stepId)?.chapter;
  const easy = cleared.find((p) => {
    const s = byId.get(p.stepId);
    return s?.easy && s.chapter === lastChapter;
  });
  if (easy) return byId.get(easy.stepId) ?? null;
  const predict = [...cleared].reverse().find((p) => byId.get(p.stepId)?.type === 'predict');
  return predict ? (byId.get(predict.stepId) ?? null) : null;
}
