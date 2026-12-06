import { describe, expect, it } from 'vitest';

import { makeChapter, makeStep } from '../../../tests/steps.ts';
import { currentVersion, latestWork, nextChapterGoal, workChapters } from './works.ts';

const chapters = [
  makeChapter(0, [
    makeStep('ch00.a'),
    makeStep('ch00.draw', { showcase: true, type: 'draw' }),
    makeStep('ch00.o', { optional: true }),
  ]),
  makeChapter(1, [makeStep('ch01.a'), makeStep('ch01.draw', { showcase: true })]),
  makeChapter(2, []),
];
const p = (stepId: string, at: string | null, output: string | null = null) => ({
  stepId,
  status: at ? 'cleared' : 'trying',
  clearedAt: at,
  showcase: output === null ? null : { code: { 'Main.java': 'x' }, output },
});

describe('作品（F-WORK-1）', () => {
  it('今の版は、必須を全部クリアした一番大きい章の版（おかわりは数えない）', () => {
    expect(currentVersion(chapters, [])).toBeNull();
    expect(currentVersion(chapters, [p('ch00.a', '1'), p('ch00.draw', '2')])).toBe('v0.0');
    expect(
      currentVersion(chapters, [p('ch00.a', '1'), p('ch01.a', '2'), p('ch01.draw', '3')]),
    ).toBe('v0.1');
  });

  it('飾る問題がある章だけ並べ、クリア前のものは showcase を出さない', () => {
    const works = workChapters(chapters, [
      p('ch00.draw', '2026-11-01', '#.#'),
      p('ch01.draw', null),
    ]);
    expect(works.map((w) => w.chapter.id)).toEqual(['ch00', 'ch01']);
    expect(works[0].items[0]).toMatchObject({ cleared: true, showcase: { output: '#.#' } });
    expect(works[1].items[0]).toMatchObject({ cleared: false, showcase: null });
  });

  it('一番新しく飾ったもの。記録の無い過去のクリアは飛ばす', () => {
    const works = workChapters(chapters, [
      p('ch00.draw', '2026-11-01', '#'),
      p('ch01.draw', '2026-11-05'),
    ]);
    expect(latestWork(works)?.step.id).toBe('ch00.draw');
  });

  it('次に完成する章と、残りの必須のステップ（高-1）', () => {
    expect(nextChapterGoal(chapters, [p('ch00.draw', '1')])).toMatchObject({
      chapter: { id: 'ch00' },
      remaining: [{ id: 'ch00.a' }],
    });
    const all = [p('ch00.a', '1'), p('ch00.draw', '2'), p('ch01.a', '3'), p('ch01.draw', '4')];
    expect(nextChapterGoal(chapters, all)).toBeNull();
  });
});
