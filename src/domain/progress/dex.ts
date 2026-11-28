// エラー図鑑の発見・捕獲（設計書 9-4）。抜粋の作り方と、記録をどう変えるかを決める純粋関数
import type { DexEntry } from '../../db/v2/types.ts';

const EXCERPT_RADIUS = 3;
const EXCERPT_MAX = 2048;

/**
 * コードの line 行目の前後3行を「 11 | …」の形で抜き出す（エラーの行は頭に >）。2KB まで。
 * line が無ければ最初の7行
 */
export function excerptAround(code: string, line: number | null): string {
  const lines = code.replace(/\r\n/g, '\n').split('\n');
  const center = line && line >= 1 && line <= lines.length ? line : null;
  const from = center ? Math.max(1, center - EXCERPT_RADIUS) : 1;
  const to = center
    ? Math.min(lines.length, center + EXCERPT_RADIUS)
    : Math.min(lines.length, 1 + EXCERPT_RADIUS * 2);
  const width = String(to).length;
  const out: string[] = [];
  for (let n = from; n <= to; n++) {
    out.push(`${n === center ? '>' : ' '} ${String(n).padStart(width)} | ${lines[n - 1]}`);
  }
  const text = out.join('\n');
  return text.length <= EXCERPT_MAX ? text : `${text.slice(0, EXCERPT_MAX - 1)}…`;
}

/** 抜粋のエラーの行（> の行）の番号。無ければ null */
export function excerptLine(excerpt: string): number | null {
  const m = /^>\s+(\d+) \|/m.exec(excerpt);
  return m ? Number(m[1]) : null;
}

export type DexChange = { put: DexEntry; event: 'discovered' | 'captured' };

/** 判定の結果に当たったエラー（hits）のうち、まだ図鑑に無いものを「発見」にする */
export function discoveries(
  existing: DexEntry[],
  hits: { id: string; line: number | null }[],
  stepId: string,
  code: string,
  now: string,
): DexChange[] {
  const known = new Set(existing.map((e) => e.errorId));
  return hits
    .filter((h) => !known.has(h.id))
    .map((h) => ({
      event: 'discovered' as const,
      put: {
        errorId: h.id,
        discoveredAt: now,
        discoveredStepId: stepId,
        discoveredExcerpt: excerptAround(code, h.line),
        capturedAt: null,
        capturedStepId: null,
        capturedExcerpt: null,
      },
    }));
}

/**
 * 全部の松明がともったときの「捕獲」: まだ捕獲していない項目のうち、このステップで出たことのあるもの
 * （seenInStep に入っている ID）。抜粋は、直したコードの同じ場所（発見したステップならその行、
 * ほかは lastLines にある、このステップで最後に出た行）
 */
export function captures(
  existing: DexEntry[],
  seenInStep: Set<string>,
  stepId: string,
  code: string,
  now: string,
  lastLines: Map<string, number | null> = new Map(),
): DexChange[] {
  return existing
    .filter((e) => e.capturedAt === null && seenInStep.has(e.errorId))
    .map((e) => {
      const line =
        lastLines.get(e.errorId) ??
        (e.discoveredStepId === stepId ? excerptLine(e.discoveredExcerpt) : null);
      return {
        event: 'captured' as const,
        put: {
          ...e,
          capturedAt: now,
          capturedStepId: stepId,
          capturedExcerpt: excerptAround(code, line),
        },
      };
    });
}
