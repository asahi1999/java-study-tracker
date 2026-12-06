// 解き直し（ライトナー方式、F-REV-1）と、技カードの銀・金（F-CARD-2）。設計書 9-2・9-3。React・Dexie に依存しない
import type { StepSummary } from '../../content/schema.ts';
import type { MetaReviewPoints, MetaWarmup, Review, TechCard } from '../../db/v2/types.ts';
import { addDaysToDate, diffInDays, toDateString } from '../../lib/date.ts';

/** 箱ごとの、次に出すまでの日数（箱1 → 1日後 … 箱5 → 30日後） */
export const LEITNER_DAYS = [1, 3, 7, 14, 30] as const;
/** 1回（1日）に出すウォームアップの最大の数 */
export const WARMUP_MAX = 2;
/** 解き直しの正解で得る点の、1日の上限（設計書 9-2） */
export const REVIEW_POINTS_PER_DAY = 2;

type Box = Review['box'];

function dueAfter(day: string, box: Box): string {
  return addDaysToDate(day, LEITNER_DAYS[box - 1]);
}

/** 解き直しの対象にする種類（説明カードと手元課題の段階は除く） */
export function isReviewable(step: Pick<StepSummary, 'type'>): boolean {
  return step.type !== 'card' && step.type !== 'project';
}

type ClearedLike = { stepId: string; status: string; clearedAt: string | null };

/**
 * まだ reviews に無い、クリア済みの問題。箱1で、クリアした日の翌日から出す
 * （過去のクリアも同じく入れる。数を画面に出さないので、たまっても急かさない）
 */
export function missingReviews(
  steps: StepSummary[],
  progress: ClearedLike[],
  reviews: Pick<Review, 'stepId'>[],
): Review[] {
  const have = new Set(reviews.map((r) => r.stepId));
  const byId = new Map(steps.map((s) => [s.id, s]));
  const out: Review[] = [];
  for (const p of progress) {
    const step = byId.get(p.stepId);
    if (p.status !== 'cleared' || !p.clearedAt || !step || !isReviewable(step)) continue;
    if (have.has(p.stepId)) continue;
    out.push({
      stepId: p.stepId,
      box: 1,
      due: dueAfter(toDateString(new Date(p.clearedAt)), 1),
      lastAt: p.clearedAt,
    });
  }
  return out;
}

/**
 * 解き直しを終えた（正解した）: 1回目で正解なら次の箱へ（5 が上限）、途中で間違えたら箱1に戻す。
 * 次に出す日は、今日から箱の日数あと
 */
export function afterReview(
  current: Review | undefined,
  stepId: string,
  firstTry: boolean,
  now: Date,
): Review {
  const box: Box = firstTry ? (Math.min(5, (current?.box ?? 1) + 1) as Box) : 1;
  return { stepId, box, due: dueAfter(toDateString(now), box), lastAt: now.toISOString() };
}

/** 今日のウォームアップで、あと何問出せるか（「今日は飛ばす」を押した日は 0） */
export function warmupRemaining(warmup: MetaWarmup | undefined, today: string): number {
  if (!warmup || warmup.day !== today) return WARMUP_MAX;
  if (warmup.skipped) return 0;
  return Math.max(0, WARMUP_MAX - warmup.done);
}

/** ウォームアップで出す問題: 期日が来たもの。期日の早い順 → 箱の小さい順 → コースの順 */
export function warmupSteps(
  steps: StepSummary[],
  reviews: Review[],
  today: string,
  max: number,
): StepSummary[] {
  if (max <= 0) return [];
  const order = new Map(steps.map((s, i) => [s.id, i]));
  const byId = new Map(steps.map((s) => [s.id, s]));
  return reviews
    .filter((r) => {
      const step = byId.get(r.stepId);
      return r.due <= today && step !== undefined && isReviewable(step);
    })
    .sort(
      (a, b) =>
        (a.due < b.due ? -1 : a.due > b.due ? 1 : 0) ||
        a.box - b.box ||
        (order.get(a.stepId) ?? 0) - (order.get(b.stepId) ?? 0),
    )
    .slice(0, max)
    .map((r) => byId.get(r.stepId) as StepSummary);
}

/** ウォームアップを1問終えた・今日は飛ばす */
export function warmupAfter(
  warmup: MetaWarmup | undefined,
  today: string,
  change: 'done' | 'skip',
): MetaWarmup {
  const base: MetaWarmup =
    warmup && warmup.day === today
      ? warmup
      : { key: 'warmup', day: today, done: 0, skipped: false };
  return change === 'done' ? { ...base, done: base.done + 1 } : { ...base, skipped: true };
}

/** 解き直しの正解の点（1点。1日2点まで）。足せたら新しい行、上限なら null */
export function addReviewPoint(
  current: MetaReviewPoints | undefined,
  today: string,
): MetaReviewPoints | null {
  const sameDay = current?.day === today;
  const todayPoints = sameDay ? current.today : 0;
  if (todayPoints >= REVIEW_POINTS_PER_DAY) return null;
  return {
    key: 'reviewPoints',
    total: (current?.total ?? 0) + 1,
    day: today,
    today: todayPoints + 1,
  };
}

export type CardPromotion = { conceptId: string; rank: 'silver' | 'gold' };

/**
 * 正解したステップの技のカードを上げる: 銅の日から7日以上あとなら銀、銀の日から30日以上あとなら金（ランクは下がらない）。
 * 上げなくても lastCorrectAt は今にする。変わったカードと、上がったものを返す
 */
export function promoteCards(
  cards: TechCard[],
  conceptIds: readonly string[],
  now: Date,
): { updated: TechCard[]; promoted: CardPromotion[] } {
  const today = toDateString(now);
  const at = now.toISOString();
  const ids = new Set(conceptIds);
  const updated: TechCard[] = [];
  const promoted: CardPromotion[] = [];
  for (const card of cards) {
    if (!ids.has(card.conceptId)) continue;
    const next: TechCard = { ...card, lastCorrectAt: at };
    if (card.rank === 'bronze' && diffInDays(today, toDateString(new Date(card.bronzeAt))) >= 7) {
      next.rank = 'silver';
      next.silverAt = at;
      promoted.push({ conceptId: card.conceptId, rank: 'silver' });
    } else if (
      card.rank === 'silver' &&
      card.silverAt &&
      diffInDays(today, toDateString(new Date(card.silverAt))) >= 30
    ) {
      next.rank = 'gold';
      next.goldAt = at;
      promoted.push({ conceptId: card.conceptId, rank: 'gold' });
    }
    updated.push(next);
  }
  return { updated, promoted };
}
