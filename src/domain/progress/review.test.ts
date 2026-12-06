import { describe, expect, it } from 'vitest';

import { makeStep } from '../../../tests/steps.ts';
import type { TechCard } from '../../db/v2/types.ts';
import {
  addReviewPoint,
  afterReview,
  missingReviews,
  promoteCards,
  warmupAfter,
  warmupRemaining,
  warmupSteps,
} from './review.ts';

const NOW = new Date('2026-12-10T10:00:00');

const cleared = (stepId: string, clearedAt: string) => ({
  stepId,
  status: 'cleared',
  clearedAt,
});

describe('解き直し（ライトナー方式、F-REV-1）', () => {
  it('クリア済みの問題を箱1で入れる。説明カード・手元課題・コースに無いもの・入れ済みは入れない', () => {
    const steps = [
      makeStep('ch00.a'),
      makeStep('ch00.card', { type: 'card' }),
      makeStep('p00.setup', { type: 'project' }),
      makeStep('ch00.b'),
    ];
    const added = missingReviews(
      steps,
      [
        cleared('ch00.a', '2026-12-01T10:00:00'),
        cleared('ch00.card', '2026-12-01T10:00:00'),
        cleared('p00.setup', '2026-12-01T10:00:00'),
        cleared('ch99.gone', '2026-12-01T10:00:00'),
        cleared('ch00.b', '2026-12-01T10:00:00'),
        { stepId: 'ch00.c', status: 'trying', clearedAt: null },
      ],
      [{ stepId: 'ch00.b' }],
    );
    expect(added).toEqual([
      { stepId: 'ch00.a', box: 1, due: '2026-12-02', lastAt: '2026-12-01T10:00:00' },
    ]);
  });

  it('1回目で正解なら次の箱（5 まで）、途中で間違えたら箱1。次の日は箱の日数あと', () => {
    expect(afterReview(undefined, 'ch00.a', true, NOW)).toMatchObject({
      box: 2,
      due: '2026-12-13',
    });
    const box4 = { stepId: 'ch00.a', box: 4 as const, due: '2026-12-10', lastAt: '' };
    expect(afterReview(box4, 'ch00.a', true, NOW)).toMatchObject({ box: 5, due: '2027-01-09' });
    const box5 = { ...box4, box: 5 as const };
    expect(afterReview(box5, 'ch00.a', true, NOW)).toMatchObject({ box: 5 });
    expect(afterReview(box4, 'ch00.a', false, NOW)).toMatchObject({ box: 1, due: '2026-12-11' });
  });

  it('ウォームアップは1日2問まで。「今日は飛ばす」の日は0。日が変われば戻る', () => {
    expect(warmupRemaining(undefined, '2026-12-10')).toBe(2);
    const one = warmupAfter(undefined, '2026-12-10', 'done');
    expect(warmupRemaining(one, '2026-12-10')).toBe(1);
    const two = warmupAfter(one, '2026-12-10', 'done');
    expect(warmupRemaining(two, '2026-12-10')).toBe(0);
    expect(warmupRemaining(two, '2026-12-11')).toBe(2);
    const skipped = warmupAfter(one, '2026-12-10', 'skip');
    expect(skipped).toMatchObject({ done: 1, skipped: true });
    expect(warmupRemaining(skipped, '2026-12-10')).toBe(0);
    expect(warmupAfter(skipped, '2026-12-11', 'done')).toEqual({
      key: 'warmup',
      day: '2026-12-11',
      done: 1,
      skipped: false,
    });
  });

  it('出すのは期日が来たもの。期日 → 箱 → コースの順', () => {
    const steps = [makeStep('ch00.a'), makeStep('ch00.b'), makeStep('ch00.c'), makeStep('ch00.d')];
    const r = (stepId: string, box: 1 | 2, due: string) => ({ stepId, box, due, lastAt: '' });
    const due = warmupSteps(
      steps,
      [
        r('ch00.d', 1, '2026-12-09'),
        r('ch00.c', 2, '2026-12-08'),
        r('ch00.b', 1, '2026-12-08'),
        r('ch00.a', 1, '2026-12-11'),
        r('ch99.gone', 1, '2026-12-01'),
      ],
      '2026-12-10',
      2,
    );
    expect(due.map((s) => s.id)).toEqual(['ch00.b', 'ch00.c']);
    expect(warmupSteps(steps, [r('ch00.d', 1, '2026-12-09')], '2026-12-10', 0)).toEqual([]);
  });

  it('解き直しの正解は1点。1日2点まで。日が変われば、また足せる', () => {
    const one = addReviewPoint(undefined, '2026-12-10');
    expect(one).toEqual({ key: 'reviewPoints', total: 1, day: '2026-12-10', today: 1 });
    const two = addReviewPoint(one ?? undefined, '2026-12-10');
    expect(two).toMatchObject({ total: 2, today: 2 });
    expect(addReviewPoint(two ?? undefined, '2026-12-10')).toBeNull();
    expect(addReviewPoint(two ?? undefined, '2026-12-11')).toMatchObject({ total: 3, today: 1 });
  });
});

describe('技カードの銀・金（F-CARD-2）', () => {
  const card = (patch: Partial<TechCard>): TechCard => ({
    conceptId: 'for',
    rank: 'bronze',
    bronzeAt: '2026-12-03T23:00:00',
    silverAt: null,
    goldAt: null,
    lastCorrectAt: '2026-12-03T23:00:00',
    ...patch,
  });

  it('銅の日から7日以上あとに正解で銀（6日では上がらない）。日付で数える', () => {
    expect(promoteCards([card({})], ['for'], NOW).promoted).toEqual([
      { conceptId: 'for', rank: 'silver' },
    ]);
    const six = promoteCards([card({ bronzeAt: '2026-12-04T00:00:00' })], ['for'], NOW);
    expect(six.promoted).toEqual([]);
    expect(six.updated[0]).toMatchObject({ rank: 'bronze', lastCorrectAt: NOW.toISOString() });
  });

  it('銀の日から30日以上あとに正解で金（29日では上がらない）。ランクは下がらない', () => {
    const silver = card({ rank: 'silver', silverAt: '2026-11-10T09:00:00' });
    const r = promoteCards([silver], ['for'], NOW);
    expect(r.promoted).toEqual([{ conceptId: 'for', rank: 'gold' }]);
    expect(r.updated[0]).toMatchObject({ rank: 'gold', goldAt: NOW.toISOString() });
    const early = card({ rank: 'silver', silverAt: '2026-11-11T09:00:00' });
    expect(promoteCards([early], ['for'], NOW).promoted).toEqual([]);
    const gold = card({ rank: 'gold', silverAt: '2026-01-01T00:00:00', goldAt: '2026-02-01' });
    expect(promoteCards([gold], ['for'], NOW).updated[0].rank).toBe('gold');
  });

  it('そのステップの技でないカードは触らない', () => {
    expect(promoteCards([card({})], ['if'], NOW)).toEqual({ updated: [], promoted: [] });
  });
});
