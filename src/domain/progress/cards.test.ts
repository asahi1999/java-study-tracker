import { describe, expect, it } from 'vitest';

import { makeStep } from '../../../tests/steps.ts';
import { cardViews, latestCards, missingBronze } from './cards.ts';

const steps = [
  makeStep('ch00.a', { concepts: ['println'] }),
  makeStep('ch00.b', { concepts: ['println', 'print'] }),
  makeStep('ch00.c', { concepts: ['for'] }),
];
const cleared = (stepId: string, at: string) => ({ stepId, status: 'cleared', clearedAt: at });

describe('技カード（設計書 9-3）', () => {
  it('過去のクリアから銅を埋める。bronzeAt はその技を含むステップを最初にクリアした時刻', () => {
    const cards = missingBronze(
      steps,
      [
        cleared('ch00.b', '2026-11-28T10:00:00.000Z'),
        cleared('ch00.a', '2026-11-27T10:00:00.000Z'),
        { stepId: 'ch00.c', status: 'trying', clearedAt: null },
      ],
      [],
    );
    expect(cards.map((c) => [c.conceptId, c.rank, c.bronzeAt])).toEqual([
      ['println', 'bronze', '2026-11-27T10:00:00.000Z'],
      ['print', 'bronze', '2026-11-28T10:00:00.000Z'],
    ]);
  });

  it('持っているカードは作らない（ランクは下がらない）', () => {
    const cards = missingBronze(
      steps,
      [cleared('ch00.b', '2026-11-28T10:00:00.000Z')],
      [{ conceptId: 'println' }],
    );
    expect(cards.map((c) => c.conceptId)).toEqual(['print']);
  });

  it('今のコースに無いステップのクリアは数えない', () => {
    expect(missingBronze(steps, [cleared('ch09.gone', '2026-11-28T10:00:00.000Z')], [])).toEqual(
      [],
    );
  });

  it('図鑑は concepts.yaml の順、ホームは新しい順に3枚', () => {
    const concepts = ['a', 'b', 'c', 'd'].map((id) => ({
      id,
      name: id,
      chapter: 0,
      oneLine: id,
    }));
    const card = (conceptId: string, at: string) => ({
      conceptId,
      rank: 'bronze' as const,
      bronzeAt: at,
      silverAt: null,
      goldAt: null,
      lastCorrectAt: at,
    });
    const cards = [
      card('b', '2026-11-01'),
      card('a', '2026-11-03'),
      card('d', '2026-11-02'),
      card('zz', '2026-11-04'),
    ];
    expect(cardViews(concepts, cards).map((v) => [v.concept.id, v.card !== null])).toEqual([
      ['a', true],
      ['b', true],
      ['c', false],
      ['d', true],
    ]);
    expect(latestCards(concepts, cards).map((v) => v.concept.id)).toEqual(['a', 'd', 'b']);
  });
});
