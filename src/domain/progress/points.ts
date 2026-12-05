// クリアで得る点（設計書 9-2）。レベルの計算はフェーズ4b。フェーズ1は progress.points に残すだけ
import type { SummaryType } from '../../content/schema.ts';

const POINTS: Record<SummaryType, number> = {
  card: 1,
  predict: 2,
  quiz: 2,
  parsons: 2,
  fill: 3,
  fix: 3,
  implement: 4,
  draw: 4,
  // 手元課題の段階（Spring も）
  project: 10,
};

export function pointsFor(type: SummaryType): number {
  return POINTS[type];
}

/** progress.kind（説明カード・手元課題の段階・それ以外） */
export function progressKind(type: SummaryType): 'card' | 'problem' | 'project-stage' {
  return type === 'card' ? 'card' : type === 'project' ? 'project-stage' : 'problem';
}
