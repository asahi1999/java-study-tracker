// 手元課題（F-PROJ）の段階の状態と、持ち時間「30分以上」の提案（設計書 9-1）。React・Dexie に依存しない
import type { GeneratedCourse, ProjectStageSummary, ProjectSummary } from '../../content/schema.ts';
import type { ProgressLike } from './nextStep.ts';

export type StageState = 'cleared' | 'current' | 'todo';

/** 段階の状態: 済、最初の未クリア（いまここ）、まだ */
export function stageStates(
  project: ProjectSummary,
  progress: Pick<ProgressLike, 'stepId' | 'status'>[],
): { stage: ProjectStageSummary; state: StageState }[] {
  const cleared = new Set(progress.filter((p) => p.status === 'cleared').map((p) => p.stepId));
  let currentGiven = false;
  return project.stages.map((stage) => {
    if (cleared.has(stage.stepId)) return { stage, state: 'cleared' };
    if (!currentGiven) {
      currentGiven = true;
      return { stage, state: 'current' };
    }
    return { stage, state: 'todo' };
  });
}

/** 最初の未クリアの段階（全部済なら null） */
export function firstOpenStage(
  project: ProjectSummary,
  progress: Pick<ProgressLike, 'stepId' | 'status'>[],
): ProjectStageSummary | null {
  return stageStates(project, progress).find((s) => s.state !== 'cleared')?.stage ?? null;
}

/**
 * 持ち時間「30分以上」（設計書 9-1）: 前の章か今の章の手元課題に未クリアの段階があれば、その最初の段階。
 * 前の章を先に見る（習い終えた章の課題から片づける）。p00（第0章）はコースの並びに入っているので除く
 */
export function suggestProjectStage(
  course: GeneratedCourse,
  progress: Pick<ProgressLike, 'stepId' | 'status'>[],
  chapter: number,
): { project: ProjectSummary; stage: ProjectStageSummary } | null {
  for (const n of [chapter - 1, chapter]) {
    if (n < 1) continue;
    const project = (course.projects ?? []).find((p) => p.chapter === n);
    if (!project) continue;
    const stage = firstOpenStage(project, progress);
    if (stage) return { project, stage };
  }
  return null;
}

/**
 * 小問を全部終えた章（必須のステップが全部クリア）のうち、手元課題に未クリアの段階があるもので一番前のもの。
 * ホームで「この章の手元課題」を目立たせる（設計書 9-1。最終レビュー 中-6。持ち時間を押さなくても気づけるように）
 */
export function projectForFinishedChapter(
  course: GeneratedCourse,
  progress: Pick<ProgressLike, 'stepId' | 'status'>[],
): { project: ProjectSummary; stage: ProjectStageSummary } | null {
  const cleared = new Set(progress.filter((p) => p.status === 'cleared').map((p) => p.stepId));
  for (const chapter of course.chapters) {
    if (chapter.number < 1) continue;
    const required = chapter.steps.filter((s) => !s.optional);
    if (required.length === 0 || !required.every((s) => cleared.has(s.id))) continue;
    const project = (course.projects ?? []).find((p) => p.chapter === chapter.number);
    if (!project) continue;
    const stage = firstOpenStage(project, progress);
    if (stage) return { project, stage };
  }
  return null;
}
