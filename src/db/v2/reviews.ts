// 解き直し（ライトナー方式、F-REV-1）の読み書き。ウォームアップ（ホームの帯）と、おかえりの宝箱の易しい解き直し（9-5）の両方で使う
import type { StepSummary } from '@/content/schema';
import {
  addReviewPoint,
  afterReview,
  missingReviews,
  warmupAfter,
  warmupRemaining,
  warmupSteps,
} from '@/domain/progress/review';
import { toDateString } from '@/lib/date';

import { v2db } from './database';
import { getMeta } from './meta';
import type { MetaWelcome } from './types';

/** クリア済みの問題のうち、まだ reviews に無いものを箱1で入れる */
export async function syncReviews(steps: StepSummary[]): Promise<void> {
  await v2db.transaction('rw', v2db.reviews, v2db.progress, async () => {
    const [progress, reviews] = await Promise.all([
      v2db.progress.toArray(),
      v2db.reviews.toArray(),
    ]);
    const added = missingReviews(steps, progress, reviews);
    if (added.length > 0) await v2db.reviews.bulkPut(added);
  });
}

/** 今日のウォームアップで出す問題（最大2問。「今日は飛ばす」を押した日は無し） */
export async function dueWarmups(steps: StepSummary[], now: Date): Promise<StepSummary[]> {
  const today = toDateString(now);
  const [warmup, reviews] = await Promise.all([getMeta('warmup'), v2db.reviews.toArray()]);
  return warmupSteps(steps, reviews, today, warmupRemaining(warmup, today));
}

export type ReviewKind = 'chest' | 'warmup';

/**
 * 解き直しで正解した: 箱を動かし（1回目で正解なら次の箱、途中で間違えたら箱1）、点を1つ足す（1日2点まで）。
 * おかえりの宝箱なら「解き直しがまだ」を消し、ウォームアップなら今日の数を1つ足す。
 * 点を足せたかを返す（レベルの増分を出すのに使う）
 */
export async function recordReviewPass(
  stepId: string,
  kind: ReviewKind,
  firstTry: boolean,
  now: Date,
): Promise<{ point: boolean }> {
  const today = toDateString(now);
  const at = now.toISOString();
  return v2db.transaction('rw', v2db.meta, v2db.reviews, async () => {
    await v2db.reviews.put(afterReview(await v2db.reviews.get(stepId), stepId, firstTry, now));
    const point = addReviewPoint(await getMeta('reviewPoints'), today);
    if (point) await v2db.meta.put(point);
    if (kind === 'warmup') {
      await v2db.meta.put(warmupAfter(await getMeta('warmup'), today, 'done'));
    } else {
      const welcome = await getMeta('welcome');
      if (welcome?.pendingReview) {
        const done: MetaWelcome = { ...welcome, pendingReview: false, at };
        await v2db.meta.put(done);
      }
    }
    return { point: point !== null };
  });
}

/** ウォームアップを今日は飛ばす（明日また出す。数は数えない） */
export async function skipWarmup(now: Date): Promise<void> {
  await v2db.transaction('rw', v2db.meta, async () => {
    await v2db.meta.put(warmupAfter(await getMeta('warmup'), toDateString(now), 'skip'));
  });
}
