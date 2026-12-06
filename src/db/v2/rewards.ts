// 技カード（銅・銀・金）の記録（設計書 9-3）。銅は過去のクリアからも埋める
import type { Concept, GeneratedCourse, StepSummary } from '@/content/schema';
import { missingBronze } from '@/domain/progress/cards';
import { levelOf, totalPoints } from '@/domain/progress/level';
import { firstOpenStage } from '@/domain/progress/projects';
import { promoteCards } from '@/domain/progress/review';
import { chapterRemaining } from '@/domain/progress/works';

import { v2db } from './database';
import { getMeta } from './meta';
import type { TechCard } from './types';

/** まだ無い銅のカードを書く。書いたカードを返す（クリアの表示に「手に入れた技カード」を出すため） */
export async function syncBronzeCards(steps: StepSummary[]): Promise<TechCard[]> {
  return v2db.transaction('rw', v2db.cards, v2db.progress, async () => {
    const [progress, cards] = await Promise.all([v2db.progress.toArray(), v2db.cards.toArray()]);
    const added = missingBronze(steps, progress, cards);
    if (added.length > 0) await v2db.cards.bulkPut(added);
    return added;
  });
}

/**
 * 正解したステップの技のカードを、日が空いていれば銀・金に上げる（後続 F-CARD-2。解き直しも含む）。
 * 上がったカードを返す
 */
export async function promoteAfterPass(
  steps: StepSummary[],
  stepId: string,
  now: Date,
): Promise<{ conceptId: string; rank: 'silver' | 'gold' }[]> {
  const conceptIds = steps.find((s) => s.id === stepId)?.concepts ?? [];
  if (conceptIds.length === 0) return [];
  return v2db.transaction('rw', v2db.cards, async () => {
    const cards = (await v2db.cards.bulkGet(conceptIds)).filter(
      (c): c is TechCard => c !== undefined,
    );
    const { updated, promoted } = promoteCards(cards, conceptIds, now);
    if (updated.length > 0) await v2db.cards.bulkPut(updated);
    return promoted;
  });
}

export type ClearRewards = {
  /** レベルが上がったときだけ（05-visual-design.md 7-9「Lv 7 → 8」） */
  levelUp: { from: number; to: number } | null;
  /** このクリアで手に入れた技カード */
  cards: Concept[];
  /** この正解で銀・金に上がった技カード */
  promoted?: { concept: Concept; rank: 'silver' | 'gold' }[];
  /** 解き直しの正解で点を足した（1日2点まで） */
  reviewPoint?: boolean;
  /** このクリアで章の必須のステップが全部そろった（作品の版が上がる）ときだけ */
  chapterDone?: ChapterDone | null;
};

export type ChapterDone = {
  number: number;
  title: string;
  version: string;
  adds: string;
  /** その章で一番新しく飾った自分の出力（無ければ null） */
  showcase: {
    title: string;
    output: string;
    render: 'text' | 'tiles';
    tiles?: Record<string, string>;
  } | null;
  /** その章の手元課題の最初の未クリアの段階（第0章と、全部済のときは null） */
  project: { id: string; title: string; n: number; minutes: number } | null;
};

/** 章の完成（このステップのクリアで、その章の必須が全部そろった）を調べる */
async function chapterDoneAfter(
  course: Pick<GeneratedCourse, 'chapters' | 'projects'>,
  stepId: string,
): Promise<ChapterDone | null> {
  const chapter = course.chapters.find((ch) =>
    ch.steps.some((s) => s.id === stepId && !s.optional),
  );
  if (!chapter) return null;
  const progress = await v2db.progress.toArray();
  if (chapterRemaining(chapter, progress).length > 0) return null;
  const byId = new Map(progress.map((p) => [p.stepId, p]));
  let showcase: ChapterDone['showcase'] = null;
  let latestAt = '';
  for (const s of chapter.steps) {
    const p = byId.get(s.id);
    if (!s.showcase || p?.status !== 'cleared' || !p.showcase || !p.clearedAt) continue;
    if (p.clearedAt >= latestAt) {
      latestAt = p.clearedAt;
      showcase = { title: s.title, output: p.showcase.output, render: s.render, tiles: s.tiles };
    }
  }
  const summary =
    chapter.number >= 1 ? (course.projects ?? []).find((p) => p.chapter === chapter.number) : null;
  const stage = summary ? firstOpenStage(summary, progress) : null;
  return {
    number: chapter.number,
    title: chapter.title,
    version: chapter.dungeon.version,
    adds: chapter.dungeon.adds,
    showcase,
    project:
      summary && stage
        ? { id: summary.id, title: summary.title, n: stage.n, minutes: stage.minutes }
        : null,
  };
}

/**
 * クリアを記録したあとに呼ぶ。初めてのクリア（firstClear）なら、そのステップの点を引いた合計と比べて
 * レベルが上がったかを返す。技カードの銅も書く
 */
export async function rewardsAfterClear(
  steps: StepSummary[],
  concepts: Concept[],
  stepId: string,
  firstClear: boolean,
  /** 渡すと、章の完成（chapterDone）も調べる */
  course?: Pick<GeneratedCourse, 'chapters' | 'projects'>,
  /** now を渡すと銀・金も調べる。reviewPoint は解き直しの正解で点を足したとき */
  extra: { now?: Date; reviewPoint?: boolean } = {},
): Promise<ClearRewards> {
  const added = await syncBronzeCards(steps);
  const promoted = extra.now ? await promoteAfterPass(steps, stepId, extra.now) : [];
  let levelUp: ClearRewards['levelUp'] = null;
  if (firstClear || extra.reviewPoint) {
    const progress = await v2db.progress.toArray();
    const total = totalPoints(progress) + ((await getMeta('reviewPoints'))?.total ?? 0);
    const gained =
      (firstClear ? (progress.find((p) => p.stepId === stepId)?.points ?? 0) : 0) +
      (extra.reviewPoint ? 1 : 0);
    const from = levelOf(total - gained);
    const to = levelOf(total);
    if (to > from) levelUp = { from, to };
  }
  const chapterDone = firstClear && course ? await chapterDoneAfter(course, stepId) : null;
  const byId = new Map(concepts.map((c) => [c.id, c]));
  return {
    levelUp,
    chapterDone,
    cards: added.map((c) => byId.get(c.conceptId)).filter((c): c is Concept => c !== undefined),
    promoted: promoted.flatMap((p) => {
      const concept = byId.get(p.conceptId);
      return concept ? [{ concept, rank: p.rank }] : [];
    }),
    reviewPoint: extra.reviewPoint ?? false,
  };
}
