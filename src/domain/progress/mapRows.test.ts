import { describe, expect, it } from 'vitest';

import type { GeneratedCourse, StepSummary } from '../../content/schema.ts';
import { mapRows } from './mapRows.ts';

const step = (id: string, patch: Partial<StepSummary> = {}): StepSummary => ({
  id,
  rev: 1,
  type: 'fill',
  title: id,
  chapter: 0,
  part: 1,
  order: 10,
  minutes: 1,
  optional: false,
  easy: false,
  goal: null,
  render: 'text',
  concepts: [],
  showcase: false,
  ...patch,
});

const course = {
  version: 'x',
  concepts: [],
  errors: [],
  gifts: [],
  chapters: [
    {
      id: 'ch00',
      number: 0,
      title: 'はじめの一歩',
      parts: [{ n: 1, title: '入口' }],
      steps: [step('ch00.a'), step('ch00.b'), step('ch00.c', { optional: true })],
    },
    { id: 'ch01', number: 1, title: '変数と計算', parts: [], steps: [] },
  ],
} as unknown as GeneratedCourse;

describe('mapRows（F-MAP-1）', () => {
  it('済・今ここ・まだ。公開済みのステップが無い章は準備中', () => {
    const rows = mapRows(course, [
      { stepId: 'ch00.a', status: 'cleared', lastOpenedAt: 't1', clearedAt: 't1' },
    ]);
    expect(rows[0].cells.map((c) => [c.step.id, c.state])).toEqual([
      ['ch00.a', 'cleared'],
      ['ch00.b', 'current'],
      ['ch00.c', 'todo'],
    ]);
    expect(rows[0]).toMatchObject({ cleared: 1, preparing: false });
    expect(rows[0].cells[0].partTitle).toBe('入口');
    expect(rows[1]).toMatchObject({ chapterId: 'ch01', preparing: true, cells: [] });
  });
});
