// domain のテストで使うステップの要約（見本。本物の教材ではない）
import type { GeneratedChapter, GeneratedCourse, StepSummary } from '../src/content/schema.ts';

export function makeStep(id: string, patch: Partial<StepSummary> = {}): StepSummary {
  return {
    id,
    rev: 1,
    type: 'fill',
    title: id,
    chapter: Number(id.slice(2, 4)),
    part: 1,
    order: 10,
    minutes: 2,
    optional: false,
    easy: false,
    goal: null,
    render: 'text',
    concepts: [],
    showcase: false,
    ...patch,
  };
}

export function makeChapter(
  number: number,
  steps: StepSummary[],
  patch: Partial<GeneratedChapter> = {},
): GeneratedChapter {
  return {
    id: `ch${String(number).padStart(2, '0')}`,
    number,
    title: `章${number}`,
    dungeon: { version: `v0.${number}`, adds: '見本' },
    plannedMinutes: 60,
    askStage: '見本',
    parts: [],
    allow: { keywords: [], apis: [] },
    project: null,
    steps,
    ...patch,
  };
}

export function makeCourse(
  chapters: GeneratedChapter[],
  patch: Partial<GeneratedCourse> = {},
): GeneratedCourse {
  return { version: 'x', chapters, projects: [], concepts: [], errors: [], gifts: [], ...patch };
}
