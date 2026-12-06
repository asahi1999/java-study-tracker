// 並べ替え（Parsons、F-STEP-5）の行。content-build（Node）と画面の両方が使うので、型を取り除くだけで動く書き方にする。
// 模範解答の行の並びを JSON に残さないように、ダミーの行と混ぜて決まった順にかき混ぜる

/** 模範解答（Solution.java）の行のうち、並べる行（空行を除き、行末の空白を落とす） */
export function solutionLines(code: string): string[] {
  return code
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .filter((line) => line.trim() !== '');
}

/** ダミーの行（distractors.txt）。空行は数えない */
export function distractorLines(text: string): string[] {
  return solutionLines(text);
}

/** 並べた行から、実行するコードを作る（最後に改行を1つ） */
export function assembleParsons(blocks: readonly string[], order: readonly number[]): string {
  if (order.length === 0) return '';
  return `${order.map((i) => blocks[i] ?? '').join('\n')}\n`;
}

/** 文字列から 32bit の種（FNV-1a） */
function seedOf(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** 決まった種から 0 以上 1 未満の数を順に出す（mulberry32） */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 画面に出す行（模範解答の行とダミーの行を混ぜたもの）。同じ問題 ID と rev なら毎回同じ順。
 * かき混ぜた結果が模範解答の順のままになったら、1つずらす
 */
export function parsonsBlocks(
  seed: string,
  solution: readonly string[],
  distractors: readonly string[],
): string[] {
  const all = [...solution, ...distractors];
  const next = random(seedOf(seed));
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  const head = all.slice(0, solution.length);
  if (all.length > 1 && head.every((line, i) => line === solution[i])) all.push(all.shift() ?? '');
  return all;
}

/** 書きかけ（行の番号の並び）を読む。壊れていたり、範囲の外・重複があれば空にする */
export function readParsonsOrder(json: string | undefined, blockCount: number): number[] {
  if (!json) return [];
  try {
    const value: unknown = JSON.parse(json);
    if (!Array.isArray(value)) return [];
    const seen = new Set<number>();
    for (const v of value) {
      if (!Number.isInteger(v) || v < 0 || v >= blockCount || seen.has(v)) return [];
      seen.add(v);
    }
    return value as number[];
  } catch {
    return [];
  }
}

/** 書きかけの files に入れる、行の番号の並びのキー（Main.java とは別） */
export const PARSONS_ORDER_FILE = '.parsons-order.json';

/**
 * 組み立てたコード（書きかけの Main.java）の行を、今の行（blocks）から文字で探し直して並びにする。
 * 教材の rev が上がると行のかき混ぜ方が変わり、番号の並びは別の行を指すので、rev が違う書きかけはこちらで読む。
 * 今の行に無い行は落とす
 */
export function orderFromCode(code: string | undefined, blocks: readonly string[]): number[] {
  const used = new Set<number>();
  const order: number[] = [];
  for (const line of solutionLines(code ?? '')) {
    const i = blocks.findIndex((b, k) => !used.has(k) && b === line);
    if (i < 0) continue;
    used.add(i);
    order.push(i);
  }
  return order;
}
