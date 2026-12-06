// 技カード（設計書 9-3、F-CARD-1・2）。銅は「その技を含むステップを初めてクリア」。
// 過去のクリアからも埋める（フェーズ1から progress に残っている分。13章）。銀・金は domain/progress/review.ts
import type { Concept, StepSummary } from '../../content/schema.ts';
import type { TechCard } from '../../db/v2/types.ts';

type ClearedLike = { stepId: string; status: string; clearedAt: string | null };

/**
 * まだ cards に無い技のうち、クリア済みのステップに含まれるものを銅にする。
 * bronzeAt は、その技を含むステップを最初にクリアした時刻
 */
export function missingBronze(
  steps: StepSummary[],
  progress: ClearedLike[],
  cards: Pick<TechCard, 'conceptId'>[],
): TechCard[] {
  const have = new Set(cards.map((c) => c.conceptId));
  const byId = new Map(steps.map((s) => [s.id, s]));
  const first = new Map<string, string>();
  for (const p of progress) {
    if (p.status !== 'cleared' || !p.clearedAt) continue;
    for (const conceptId of byId.get(p.stepId)?.concepts ?? []) {
      if (have.has(conceptId)) continue;
      const at = first.get(conceptId);
      if (!at || p.clearedAt < at) first.set(conceptId, p.clearedAt);
    }
  }
  return [...first]
    .sort(([a, x], [b, y]) => (x === y ? a.localeCompare(b) : x < y ? -1 : 1))
    .map(([conceptId, at]) => ({
      conceptId,
      rank: 'bronze',
      bronzeAt: at,
      silverAt: null,
      goldAt: null,
      lastCorrectAt: at,
    }));
}

/** ランクの表示名 */
export const RANK_LABELS: Record<TechCard['rank'], string> = {
  bronze: '銅',
  silver: '銀',
  gold: '金',
};

/** ランクが上がった日（無ければ銅の日） */
export function rankDate(card: TechCard): string {
  return card.goldAt ?? card.silverAt ?? card.bronzeAt;
}

export type CardView = { concept: Concept; card: TechCard | null };

/** 図鑑の並び: concepts.yaml の順。今のコースに無い技のカードは出さない（設計書 3-2） */
export function cardViews(concepts: Concept[], cards: TechCard[]): CardView[] {
  const byId = new Map(cards.map((c) => [c.conceptId, c]));
  return concepts.map((concept) => ({ concept, card: byId.get(concept.id) ?? null }));
}

/** 手に入れた順に新しいものから（ホームの「最後の3枚」） */
export function latestCards(concepts: Concept[], cards: TechCard[], n = 3): CardView[] {
  const known = new Map(concepts.map((c) => [c.id, c]));
  return [...cards]
    .filter((c) => known.has(c.conceptId))
    .sort((a, b) => (a.bronzeAt === b.bronzeAt ? 0 : a.bronzeAt < b.bronzeAt ? 1 : -1))
    .slice(0, n)
    .map((card) => ({ concept: known.get(card.conceptId) as Concept, card }));
}
