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
