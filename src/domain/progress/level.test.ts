import { describe, expect, it } from 'vitest';

import { makeStep } from '../../../tests/steps.ts';
import { levelInfo, levelOf, pointsForLevel, toNextText, totalPoints } from './level.ts';

const cleared = (stepId: string, points: number, at = '2026-12-01T10:00:00.000Z') => ({
  stepId,
  status: 'cleared' as const,
  lastOpenedAt: at,
  clearedAt: at,
  points,
});

describe('レベル（設計書 9-2）', () => {
  it('T(L) = 10 × (L − 1) + floor((L − 1)² / 2)', () => {
    expect(pointsForLevel(1)).toBe(0);
    expect(pointsForLevel(2)).toBe(10);
    expect(pointsForLevel(3)).toBe(22);
    expect(pointsForLevel(5)).toBe(48);
    expect(pointsForLevel(10)).toBe(130);
    expect(pointsForLevel(20)).toBe(370);
    expect(pointsForLevel(30)).toBe(710);
  });

  it('今のレベルは T(L) ≤ 合計点 の最大の L（境目ちょうどで上がる）', () => {
    expect(levelOf(0)).toBe(1);
    expect(levelOf(9)).toBe(1);
    expect(levelOf(10)).toBe(2);
    expect(levelOf(21)).toBe(2);
    expect(levelOf(22)).toBe(3);
    expect(levelOf(715)).toBe(30);
  });

  it('点はクリアしたものだけ。今のコースに無いステップの点も数える（減らない）', () => {
    expect(
      totalPoints([
        { status: 'cleared', points: 3 },
        { status: 'trying', points: 0 },
        { status: 'cleared', points: 10 },
      ]),
    ).toBe(13);
  });

  it('次までの残りは「先へ」の順に未クリアの点を足して届くまでのステップ数', () => {
    const steps = [
      makeStep('ch00.a', { type: 'card' }), // 1
      makeStep('ch00.b', { type: 'implement' }), // 4
      makeStep('ch00.c', { type: 'fill' }), // 3
      makeStep('ch00.d', { type: 'predict' }), // 2
      makeStep('ch00.e', { type: 'implement' }), // 4
    ];
    // a をクリア → 1点。L2 まであと9点: b(4) + c(3) + d(2) = 9 → 3 ステップ
    const info = levelInfo(steps, [cleared('ch00.a', 1)]);
    expect(info.level).toBe(1);
    expect(info.toNext).toEqual({ kind: 'steps', count: 3 });
    expect(info.ratio).toBeCloseTo(0.1);
    expect(toNextText(info.toNext)).toBe('次まで 3 ステップ');
  });

  it('最後にクリアしたものの次から数え、最後まで行ったら頭に戻る', () => {
    const steps = [
      makeStep('ch00.a', { type: 'implement' }),
      makeStep('ch00.b', { type: 'card' }),
      makeStep('ch00.c', { type: 'card' }),
    ];
    // c をクリア（1点）。次は a(4) → b(1) → 届かない（あと 9 点）
    const info = levelInfo(steps, [cleared('ch00.c', 1)]);
    expect(info.toNext).toEqual({ kind: 'points', count: 9 });
    expect(toNextText(info.toNext)).toBe('次まで 9 点');
  });

  it('過去のクリア（フェーズ1からの progress.points）もそのまま数える', () => {
    const steps = [makeStep('ch00.a'), makeStep('ch00.b')];
    const info = levelInfo(steps, [cleared('ch00.a', 3), cleared('old.removed', 20)]);
    expect(info.total).toBe(23);
    expect(info.level).toBe(3);
  });
});
