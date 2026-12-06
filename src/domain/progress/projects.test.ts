import { describe, expect, it } from 'vitest';

import { makeChapter, makeCourse, makeStep } from '../../../tests/steps.ts';
import type { ProjectSummary } from '../../content/schema.ts';
import { levelInfo } from './level.ts';
import { mapRows } from './mapRows.ts';
import { chooseNextStep, courseSteps, projectIdOf, stepHref } from './nextStep.ts';
import {
  firstOpenStage,
  projectForFinishedChapter,
  stageStates,
  suggestProjectStage,
} from './projects.ts';

function project(id: string, chapter: number, n = 3): ProjectSummary {
  return {
    id,
    rev: 1,
    chapter,
    title: `課題${id}`,
    mainFile: 'A.java',
    stages: Array.from({ length: n }, (_, i) => ({
      id: `s${i + 1}`,
      stepId: `${id}.s${i + 1}`,
      n: i + 1,
      title: `段階${i + 1}`,
      minutes: 20,
      file: 'A.java',
    })),
  };
}

const cleared = (stepId: string, clearedAt = '2026-12-01T00:00:00Z') => ({
  stepId,
  status: 'cleared' as const,
  lastOpenedAt: clearedAt,
  clearedAt,
  points: 1,
});

const course = makeCourse(
  [
    makeChapter(0, [makeStep('ch00.a'), makeStep('ch00.b')]),
    makeChapter(1, [makeStep('ch01.a')]),
    makeChapter(2, [makeStep('ch02.a')]),
  ],
  { projects: [project('p00', 0, 1), project('p01', 1), project('p02', 2)] },
);

describe('コースの並びと手元課題（設計書 9-1）', () => {
  it('p00 の段階だけ、第0章の最後に入る', () => {
    expect(courseSteps(course).map((s) => s.id)).toEqual([
      'ch00.a',
      'ch00.b',
      'p00.s1',
      'ch01.a',
      'ch02.a',
    ]);
    const p00 = courseSteps(course)[2];
    expect(p00).toMatchObject({ type: 'project', minutes: 20, chapter: 0 });
  });

  it('第0章の小問を終えると、次の1ステップは p00', () => {
    const next = chooseNextStep(courseSteps(course), [cleared('ch00.a'), cleared('ch00.b')]);
    expect(next).toMatchObject({ kind: 'step', step: { id: 'p00.s1' } });
  });

  it('行き先と課題 ID', () => {
    expect(projectIdOf('p02.walls')).toBe('p02');
    expect(projectIdOf('ch02.walls')).toBeNull();
    expect(stepHref({ id: 'p00.s1' })).toBe('/project/p00');
    expect(stepHref({ id: 'ch00.a' })).toBe('/step/ch00.a');
  });

  it('レベルの「次まで ◯ステップ」に手元課題の段階を数えない', () => {
    const info = levelInfo(courseSteps(course), [
      { ...cleared('ch00.a'), points: 3 },
      { ...cleared('ch00.b'), points: 3 },
    ]);
    // 残り 10 − 6 = 4点。p00（10点）を数えると1ステップ、数えなければ ch01.a・ch02.a の2ステップ（各3点）
    expect(info.toNext).toEqual({ kind: 'steps', count: 2 });
  });
});

describe('段階の状態', () => {
  it('済・いまここ（最初の未クリア）・まだ', () => {
    const states = stageStates(project('p01', 1), [cleared('p01.s1')]);
    expect(states.map((s) => s.state)).toEqual(['cleared', 'current', 'todo']);
    expect(firstOpenStage(project('p01', 1), [cleared('p01.s1')])?.id).toBe('s2');
    expect(
      firstOpenStage(
        project('p01', 1),
        ['p01.s1', 'p01.s2', 'p01.s3'].map((id) => cleared(id)),
      ),
    ).toBeNull();
  });
});

describe('持ち時間「30分以上」（suggestProjectStage）', () => {
  it('前の章の課題の残りを先に出す', () => {
    expect(suggestProjectStage(course, [], 2)).toMatchObject({
      project: { id: 'p01' },
      stage: { id: 's1' },
    });
  });
  it('前の章が済なら今の章', () => {
    const done = ['p01.s1', 'p01.s2', 'p01.s3'].map((id) => cleared(id));
    expect(suggestProjectStage(course, [...done, cleared('p02.s1')], 2)).toMatchObject({
      project: { id: 'p02' },
      stage: { id: 's2' },
    });
  });
  it('第0章（p00 はコースの並びにある）や、残りが無ければ null', () => {
    expect(suggestProjectStage(course, [], 0)).toBeNull();
    const all = ['p01.s1', 'p01.s2', 'p01.s3', 'p02.s1', 'p02.s2', 'p02.s3'].map((id) =>
      cleared(id),
    );
    expect(suggestProjectStage(course, all, 2)).toBeNull();
  });
});

describe('地図の手元課題', () => {
  it('第0章は p00 をマスに入れ、第1章からは課題の段階の行を出す', () => {
    const rows = mapRows(course, [cleared('p01.s1')]);
    expect(rows[0].cells.map((c) => c.step.id)).toContain('p00.s1');
    expect(rows[0].project).toBeNull();
    expect(rows[1].project?.summary.id).toBe('p01');
    expect(rows[1].project?.stages.map((s) => s.state)).toEqual(['cleared', 'current', 'todo']);
  });
});

describe('小問を終えた章の手元課題（最終レビュー 中-6）', () => {
  it('必須を全部クリアした章で、未クリアの段階がある一番前の課題。p00 は除く', () => {
    expect(projectForFinishedChapter(course, [cleared('ch00.a'), cleared('ch00.b')])).toBeNull();
    expect(projectForFinishedChapter(course, [cleared('ch01.a')])).toMatchObject({
      project: { id: 'p01' },
      stage: { n: 1 },
    });
    const done = ['p01.s1', 'p01.s2', 'p01.s3'].map((id) => cleared(id));
    expect(projectForFinishedChapter(course, [cleared('ch01.a'), ...done])).toBeNull();
  });
});
