// 地図（F-MAP-1、設計書 1-3、05-visual-design.md 7-11）の行を作る純粋関数。
// 章ごとに1行。マスは 済・今ここ・まだ。おかわりは点線。公開済みのステップが無い章は「準備中」
import type { GeneratedCourse, StepSummary } from '../../content/schema.ts';
import { chooseNextStep, courseSteps, type ProgressLike } from './nextStep.ts';

export type MapCellState = 'cleared' | 'current' | 'todo';

export type MapCell = { step: StepSummary; state: MapCellState; partTitle: string | null };

export type MapRow = {
  chapterId: string;
  number: number;
  title: string;
  cells: MapCell[];
  /** 公開済みのステップが無い章（題名だけ灰色で出す） */
  preparing: boolean;
  cleared: number;
};

export function mapRows(course: GeneratedCourse, progress: ProgressLike[]): MapRow[] {
  const cleared = new Set(progress.filter((p) => p.status === 'cleared').map((p) => p.stepId));
  const next = chooseNextStep(courseSteps(course), progress);
  const currentId = next.kind === 'step' ? next.step.id : null;
  return course.chapters.map((ch) => {
    const cells = ch.steps.map((step) => ({
      step,
      state: cleared.has(step.id)
        ? ('cleared' as const)
        : step.id === currentId
          ? ('current' as const)
          : ('todo' as const),
      partTitle: ch.parts.find((p) => p.n === step.part)?.title ?? null,
    }));
    return {
      chapterId: ch.id,
      number: ch.number,
      title: ch.title,
      cells,
      preparing: cells.length === 0,
      cleared: cells.filter((c) => c.state === 'cleared').length,
    };
  });
}
