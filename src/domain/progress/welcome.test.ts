import { describe, expect, it } from 'vitest';

import { makeStep } from '../../../tests/steps.ts';
import { chestGrade, gapDays, nextGift, ownedGifts, reviewStep, welcomeOnBoot } from './welcome.ts';

// 端末の時刻で日を数える（夜遅くと朝早くでも、日付が変われば1日）
const at = (date: string, time = '12:00') => new Date(`${date}T${time}:00`);

describe('おかえりの宝箱（設計書 9-5）', () => {
  it('空いた日数は日単位（端末の時刻）', () => {
    expect(gapDays(at('2026-12-01', '23:59').toISOString(), at('2026-12-02', '00:01'))).toBe(1);
    expect(gapDays(at('2026-12-01').toISOString(), at('2026-12-01', '23:00'))).toBe(0);
  });

  it.each([
    [6, null],
    [7, 'wood'],
    [13, 'wood'],
    [14, 'silver'],
    [27, 'silver'],
    [28, 'gold'],
    [90, 'gold'],
  ])('%i 日空いたら %s', (gap, grade) => {
    expect(chestGrade(gap)).toBe(grade);
  });

  it.each([
    ['2026-11-25', null], // 6 日
    ['2026-11-24', 'wood'], // 7 日
    ['2026-11-18', 'wood'], // 13 日
    ['2026-11-17', 'silver'], // 14 日
    ['2026-11-04', 'silver'], // 27 日
    ['2026-11-03', 'gold'], // 28 日
  ])('起動時: 前回 %s・今日 12/1 なら %s', (last, grade) => {
    const result = welcomeOnBoot(undefined, at(last).toISOString(), at('2026-12-01'));
    if (grade === null) {
      expect(result).toBeNull();
    } else {
      expect(result?.pendingChest?.grade).toBe(grade);
      expect(result?.pendingReview).toBe(true);
    }
  });

  it('初めての起動では置かない', () => {
    expect(welcomeOnBoot(undefined, undefined, at('2026-12-01'))).toBeNull();
  });

  it('開けていない宝箱があれば、新しく置かない（あとで開ける。1回の「おかえり」で1つ）', () => {
    const current = {
      key: 'welcome' as const,
      pendingChest: { gapDays: 8, grade: 'wood' as const },
      pendingReview: true,
      at: at('2026-11-01').toISOString(),
    };
    expect(welcomeOnBoot(current, at('2026-11-01').toISOString(), at('2026-12-01'))).toBeNull();
  });

  it('開けたあと（pendingChest が空）なら、また7日空いたときに置く', () => {
    const current = {
      key: 'welcome' as const,
      pendingChest: null,
      pendingReview: false,
      at: at('2026-11-01').toISOString(),
    };
    const result = welcomeOnBoot(current, at('2026-11-20').toISOString(), at('2026-12-01'));
    expect(result?.pendingChest).toEqual({ gapDays: 11, grade: 'wood' });
  });
});

describe('おみやげ（設計書 9-5）', () => {
  const gifts = [
    { id: 'floor-moss', name: '苔の石畳', tile: 'floor' as const, sprite: 'floor-moss' },
    { id: 'wall-brick', name: '赤れんがの壁', tile: 'wall' as const, sprite: 'wall-brick' },
  ];
  it('まだもらっていない最初のもの。全部もらったら null', () => {
    expect(nextGift(gifts, [])?.id).toBe('floor-moss');
    expect(nextGift(gifts, [{ gift: 'floor-moss' }])?.id).toBe('wall-brick');
    expect(nextGift(gifts, [{ gift: 'floor-moss' }, { gift: null }, { gift: 'wall-brick' }])).toBe(
      null,
    );
  });
  it('もらったものは gifts.yaml の順', () => {
    expect(ownedGifts(gifts, [{ gift: 'wall-brick' }]).map((g) => g.id)).toEqual(['wall-brick']);
  });
});

describe('易しい解き直し（設計書 9-5）', () => {
  const steps = [
    makeStep('ch00.p', { type: 'predict' }),
    makeStep('ch00.e', { easy: true }),
    makeStep('ch01.p', { type: 'predict' }),
    makeStep('ch01.e1', { easy: true }),
    makeStep('ch01.e2', { easy: true }),
    makeStep('ch01.x'),
  ];
  const c = (stepId: string, day: string) => ({
    stepId,
    status: 'cleared',
    clearedAt: `2026-11-${day}T10:00:00.000Z`,
  });

  it('最後にクリアした章の easy のうち、一番前にクリアしたもの', () => {
    expect(
      reviewStep(steps, [
        c('ch00.e', '01'),
        c('ch01.e2', '02'),
        c('ch01.e1', '03'),
        c('ch01.x', '04'),
      ])?.id,
    ).toBe('ch01.e2');
  });

  it('その章に easy が無ければ、直近にクリアした予想問題', () => {
    expect(
      reviewStep(steps, [
        c('ch00.p', '01'),
        c('ch00.e', '02'),
        c('ch01.p', '03'),
        c('ch01.x', '04'),
      ])?.id,
    ).toBe('ch01.p');
  });

  it('どちらも無ければ null', () => {
    expect(reviewStep(steps, [c('ch01.x', '04')])).toBeNull();
    expect(reviewStep(steps, [])).toBeNull();
  });
});
