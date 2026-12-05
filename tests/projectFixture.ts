// 画面のテストで使う手元課題の見本（本物の教材ではない。設計書 14章）
import type { ContentSource } from '@/content/loader';
import type { ProjectContent, ProjectSummary } from '@/content/schema';

export const SAMPLE_PROJECT: ProjectContent = {
  id: 'p01',
  rev: 1,
  chapter: 0,
  title: '見本の課題',
  source: 'compact',
  mainFile: 'One.java',
  learnerFiles: ['One.java', 'Two.java'],
  stages: [
    {
      id: 'one',
      n: 1,
      title: '見本の段階1',
      file: 'One.java',
      minutes: 15,
      mode: 'output',
      cases: [{ name: '見本', stdin: '', expected: '#.#\n' }],
      stepId: 'p01.one',
      body: '見本の段階1の本文。',
      hints: ['見本のヒント1', '見本のヒント2', '見本のヒント3'],
    },
    {
      id: 'two',
      n: 2,
      title: '見本の段階2',
      file: 'Two.java',
      minutes: 20,
      mode: 'tests',
      cases: [],
      stepId: 'p01.two',
      body: '見本の段階2の本文。',
      hints: ['h1', 'h2', 'h3'],
    },
  ],
  summary: '見本のまとめ。',
  starter: [],
  given: [],
  tests: null,
};

export function summaryOf(p: ProjectContent, chapter = p.chapter): ProjectSummary {
  return {
    id: p.id,
    rev: p.rev,
    chapter,
    title: p.title,
    mainFile: p.mainFile,
    stages: p.stages.map((s) => ({
      id: s.id,
      stepId: s.stepId,
      n: s.n,
      title: s.title,
      minutes: s.minutes,
      file: s.file,
    })),
  };
}

/** 見本の教材に手元課題を1つ足す（chapter を 0 にすると、第0章の最後に入る） */
export function withProject(
  project: ProjectContent = SAMPLE_PROJECT,
): (c: ContentSource) => ContentSource {
  return (c) => ({
    ...c,
    course: { ...c.course, projects: [summaryOf(project)] },
    loadProjects: async () => ({ projects: [project] }),
  });
}
