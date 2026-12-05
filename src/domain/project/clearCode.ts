// クリアコード（設計書 6-7）。形は JQ1-<課題ID>-<passed>/<total>-<確認用4文字>。
// 確認用4文字は "<課題ID>|<passed>|<total>|<rev>" の FNV-1a 32bit を 36^4 で割った余りを、
// 36進数の大文字4桁にしたもの。目的は打ち間違いの防止だけ（不正は防がない）。
// Check.java の中の同じ計算（java/workspace/Check.java）と、java/test-vectors/clear-code.json で一致を確かめる

export const CLEAR_CODE_RE = /JQ1-(p\d{2})-(\d{1,2})\/(\d{1,2})-([0-9A-Z]{4})/;

export function fnv1a32(text: string): number {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(text)) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function checkChars(projectId: string, passed: number, total: number, rev: number): string {
  const h = fnv1a32(`${projectId}|${passed}|${total}|${rev}`);
  return (h % 36 ** 4).toString(36).toUpperCase().padStart(4, '0');
}

export function clearCode(projectId: string, passed: number, total: number, rev: number): string {
  return `JQ1-${projectId}-${passed}/${total}-${checkChars(projectId, passed, total, rev)}`;
}

export type ParsedClearCode = { projectId: string; passed: number; total: number; check: string };

/** 文の中から最初のクリアコードを取り出す（大文字・小文字は区別しない。確認用の文字は大文字にする） */
export function findClearCode(text: string): ParsedClearCode | null {
  const m = new RegExp(CLEAR_CODE_RE.source, 'i').exec(text);
  if (!m) return null;
  return {
    projectId: m[1].toLowerCase(),
    passed: Number(m[2]),
    total: Number(m[3]),
    check: m[4].toUpperCase(),
  };
}

export type ClearCodeCheck =
  | { kind: 'ok'; passed: number; total: number; oldRev: boolean }
  | { kind: 'other-project'; projectId: string }
  | { kind: 'mismatch' };

/**
 * 貼られたクリアコードを、開いている課題と照らす。今の rev で合わなければ rev − 1 でも試す（古い作業フォルダ）
 */
export function verifyClearCode(
  code: ParsedClearCode,
  projectId: string,
  rev: number,
  stageCount: number,
): ClearCodeCheck {
  if (code.projectId !== projectId) return { kind: 'other-project', projectId: code.projectId };
  if (code.total !== stageCount || code.passed > code.total) return { kind: 'mismatch' };
  if (checkChars(projectId, code.passed, code.total, rev) === code.check)
    return { kind: 'ok', passed: code.passed, total: code.total, oldRev: false };
  if (rev > 1 && checkChars(projectId, code.passed, code.total, rev - 1) === code.check)
    return { kind: 'ok', passed: code.passed, total: code.total, oldRev: true };
  return { kind: 'mismatch' };
}
