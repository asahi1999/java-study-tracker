// 作品（F-WORK-1、設計書 1-3）。章ごとに、作品に飾る問題（showcase）の自分の出力を並べる
import type { GeneratedChapter, StepSummary } from '../../content/schema.ts';

type ProgressLike = {
  stepId: string;
  status: string;
  clearedAt: string | null;
  showcase: { code: Record<string, string>; output: string } | null;
};

/** 今の版 = 必須のステップを全部クリアした章のうち、一番大きい章の dungeon.version。無ければ null（v0.0 作りかけ） */
export function currentVersion(
  chapters: GeneratedChapter[],
  progress: ProgressLike[],
): string | null {
  const cleared = new Set(progress.filter((p) => p.status === 'cleared').map((p) => p.stepId));
  let version: string | null = null;
  for (const ch of chapters) {
    const required = ch.steps.filter((s) => !s.optional);
    if (required.length > 0 && required.every((s) => cleared.has(s.id)))
      version = ch.dungeon.version;
  }
  return version;
}

/** 章の完成（版が上がる）まで残っている必須のステップ（並び順）。currentVersion と同じ条件 */
export function chapterRemaining(
  chapter: GeneratedChapter,
  progress: Pick<ProgressLike, 'stepId' | 'status'>[],
): StepSummary[] {
  const cleared = new Set(progress.filter((p) => p.status === 'cleared').map((p) => p.stepId));
  return chapter.steps.filter((s) => !s.optional && !cleared.has(s.id));
}

/**
 * 次に完成する章: 必須のステップがあって、まだ完成していない章のうち一番前のもの。
 * 「v0.0 の完成まで あと 1 ステップ」と、そのステップへの入口に使う（最終レビュー 高-1）
 */
export function nextChapterGoal(
  chapters: GeneratedChapter[],
  progress: Pick<ProgressLike, 'stepId' | 'status'>[],
): { chapter: GeneratedChapter; remaining: StepSummary[] } | null {
  for (const chapter of chapters) {
    if (!chapter.steps.some((s) => !s.optional)) continue;
    const remaining = chapterRemaining(chapter, progress);
    if (remaining.length > 0) return { chapter, remaining };
  }
  return null;
}

export type WorkItem = {
  step: StepSummary;
  /** クリア済みか（記録する前にクリアしたものは、showcase が無いことがある） */
  cleared: boolean;
  showcase: ProgressLike['showcase'];
  clearedAt: string | null;
};

export type WorkChapter = { chapter: GeneratedChapter; items: WorkItem[] };

/** 作品に飾る問題がある章だけ */
export function workChapters(
  chapters: GeneratedChapter[],
  progress: ProgressLike[],
): WorkChapter[] {
  const byId = new Map(progress.map((p) => [p.stepId, p]));
  return chapters
    .map((chapter) => ({
      chapter,
      items: chapter.steps
        .filter((s) => s.showcase)
        .map((step) => {
          const p = byId.get(step.id);
          return {
            step,
            cleared: p?.status === 'cleared',
            showcase: p?.status === 'cleared' ? (p.showcase ?? null) : null,
            clearedAt: p?.clearedAt ?? null,
          };
        }),
    }))
    .filter((c) => c.items.length > 0);
}

/** 一番新しく飾ったもの（ホームの作品のカード） */
export function latestWork(works: WorkChapter[]): WorkItem | null {
  let latest: WorkItem | null = null;
  for (const item of works.flatMap((w) => w.items)) {
    if (!item.showcase || !item.clearedAt) continue;
    if (!latest || item.clearedAt > (latest.clearedAt ?? '')) latest = item;
  }
  return latest;
}
