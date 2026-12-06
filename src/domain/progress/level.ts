// レベル（設計書 9-2、F-LV-1）。保存せず、毎回 progress の点から計算する（過去のクリアも数える）
import type { StepSummary } from '../../content/schema.ts';
import { courseOrderFromNext, type ProgressLike } from './nextStep.ts';
import { pointsFor } from './points.ts';

/** レベル L になるのに必要な合計点 T(L) = 10 × (L − 1) + floor((L − 1)² / 2) */
export function pointsForLevel(level: number): number {
  const n = Math.max(0, level - 1);
  return 10 * n + Math.floor((n * n) / 2);
}

/** 今のレベル = T(L) ≤ 合計点 となる最大の L（最低 1） */
export function levelOf(total: number): number {
  let level = 1;
  while (pointsForLevel(level + 1) <= total) level++;
  return level;
}

/** 点の合計。今のコースに無いステップの点も数える（レベルは減らない。F-LV-1） */
export function totalPoints(progress: { status: string; points: number }[]): number {
  return progress.reduce((sum, p) => sum + (p.status === 'cleared' ? p.points : 0), 0);
}

export type ToNext = { kind: 'steps'; count: number } | { kind: 'points'; count: number };

export type LevelInfo = {
  level: number;
  total: number;
  /** 今のレベルの中で進んだ割合（0〜1。目盛りの飾りに使う） */
  ratio: number;
  toNext: ToNext;
};

/**
 * 次のレベルまでの残り: 「先へ」の順（9-1）に未クリアのステップの点を足していき、
 * T(L+1) − 合計点 に届くまでのステップの数。届かない（教材が足りない）ときは点で返す
 */
export function levelInfo(
  steps: StepSummary[],
  progress: (ProgressLike & { points: number })[],
  /** 解き直しの正解の点（meta.reviewPoints。後続 F-REV-1） */
  reviewPoints = 0,
  shortcut = false,
): LevelInfo {
  const total = totalPoints(progress) + reviewPoints;
  const level = levelOf(total);
  const base = pointsForLevel(level);
  const need = pointsForLevel(level + 1) - total;
  const ratio = (total - base) / (pointsForLevel(level + 1) - base);
  let gained = 0;
  let count = 0;
  for (const step of courseOrderFromNext(steps, progress, shortcut)) {
    // 手元課題の段階は数えない（9-2）
    if (step.type === 'project') continue;
    gained += pointsFor(step.type);
    count++;
    if (gained >= need) return { level, total, ratio, toNext: { kind: 'steps', count } };
  }
  return { level, total, ratio, toNext: { kind: 'points', count: need } };
}

/** 読み上げとツールチップの文（05-visual-design.md 7-9） */
export function toNextText(toNext: ToNext): string {
  return toNext.kind === 'steps' ? `次まで ${toNext.count} ステップ` : `次まで ${toNext.count} 点`;
}
