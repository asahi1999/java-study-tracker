// 「使ってよい文法・API」の検査（設計書 6-10。簡易）。course.yaml の allow（第0〜N章の合計）と allowExtra、
// そのファイル（と配るファイル）で宣言した名前の外のものを見つける。
// 取り出すもの: キーワード、Type.method(（static）、.method(（インスタンス。名前だけで照合）、型として使った大文字始まりの名前、
// ->（case・default の後ろ以外はラムダ）、::、配列の [、型引数の <、三項演算子の ?、拡張 for、注釈、try-with-resources
import { maskCommentsAndStrings, unescapeUnicode } from '../../src/domain/java/strip.ts';

export type AllowSpec = { keywords: string[]; apis: string[] };
export type AllowHit = { token: string; line: number };

const KEYWORDS = new Set([
  'abstract',
  'assert',
  'boolean',
  'break',
  'byte',
  'case',
  'catch',
  'char',
  'class',
  'continue',
  'default',
  'do',
  'double',
  'else',
  'enum',
  'extends',
  'final',
  'finally',
  'float',
  'for',
  'if',
  'implements',
  'import',
  'instanceof',
  'int',
  'interface',
  'long',
  'native',
  'new',
  'package',
  'private',
  'protected',
  'public',
  'return',
  'short',
  'static',
  'strictfp',
  'super',
  'switch',
  'synchronized',
  'this',
  'throw',
  'throws',
  'transient',
  'try',
  'void',
  'volatile',
  'while',
  'true',
  'false',
  'null',
]);
/** 文脈で決まるキーワード（後ろに名前が続くときだけキーワードとして数える） */
const CONTEXTUAL: Record<string, RegExp> = {
  var: /\bvar\s+[A-Za-z_$]/g,
  record: /\brecord\s+[A-Z]/g,
  sealed: /\bsealed\s+(?:abstract\s+)?(?:class|interface)\b/g,
  permits: /\bpermits\s+[A-Z]/g,
  yield: /\byield\s+[^=;]/g,
};
const CONTROL = new Set([
  'if',
  'for',
  'while',
  'switch',
  'catch',
  'synchronized',
  'try',
  'return',
  'new',
]);

const isType = (name: string) => /^[A-Z]/.test(name) && /[a-z]/.test(name);

function lineOf(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) if (text[i] === '\n') line++;
  return line;
}

/** そのソースで宣言した名前（クラス・メソッド・レコードの部品・型引数） */
export function declaredNames(masked: string): Set<string> {
  const names = new Set<string>();
  for (const m of masked.matchAll(/\b(?:class|record|interface|enum)\s+([A-Za-z_$][\w$]*)/g))
    names.add(m[1]);
  for (const m of masked.matchAll(
    /\b([A-Za-z_$][\w$]*)\s*\([^()]*\)\s*(?:throws\s+[\w$.,\s]+)?\{/g,
  )) {
    if (!CONTROL.has(m[1]) && !KEYWORDS.has(m[1])) names.add(m[1]);
  }
  for (const m of masked.matchAll(/\brecord\s+[\w$]+\s*(?:<[^>]*>)?\s*\(([^)]*)\)/g)) {
    for (const part of m[1].split(',')) {
      const name = /([A-Za-z_$][\w$]*)\s*$/.exec(part.trim())?.[1];
      if (name) names.add(name);
    }
  }
  for (const m of masked.matchAll(/<\s*([A-Z][\w$]*)\s*(?:extends\s+[^>]+)?>/g)) {
    if (!isType(m[1])) names.add(m[1]);
  }
  return names;
}

export type AllowContext = {
  allow: AllowSpec;
  /** 配るファイル（given）で宣言した名前 */
  extraNames?: Iterable<string>;
};

/** 使ってよい文法の外のものを、最初に出てきた行と一緒に返す（同じものは1回だけ） */
export function findNotAllowed(source: string, ctx: AllowContext): AllowHit[] {
  const raw = unescapeUnicode(source);
  // import・package の文の中身は見ない（import のキーワードだけ数える）
  const blank = (text: string) => text.replace(/[^\n]/g, ' ');
  const stripped = maskCommentsAndStrings(raw);
  // import static は、そのクラスの名前を書かずにメソッドを呼べるので、キーワードとして数える（コードレビュー 2〜4a M-6）
  const staticImports = [...stripped.matchAll(/\bimport\s+static\b/g)].map((m) => m.index ?? 0);
  const masked = stripped
    .replace(
      /\b(import|package)(\s[^;{}]*);/g,
      (_all, kw: string, rest: string) => `${kw}${blank(rest)};`,
    )
    // パッケージ名つきの名前（java.util.Arrays・new java.util.ArrayList）は、最後の型の名前で見る（M-6）
    .replace(/(?<![\w$.])(?:[a-z][\w$]*\s*\.\s*)+(?=[A-Z])/g, blank);
  const keywords = new Set(ctx.allow.keywords);
  const apis = new Set(ctx.allow.apis);
  const declared = declaredNames(masked);
  for (const n of ctx.extraNames ?? []) declared.add(n);
  const instanceNames = new Set<string>();
  const typeNames = new Set<string>();
  for (const api of apis) {
    const hash = api.indexOf('#');
    if (hash >= 0) {
      instanceNames.add(api.slice(hash + 1));
      typeNames.add(api.slice(0, hash).split('.')[0]);
    } else if (api.startsWith('new ')) {
      typeNames.add(api.slice(4).trim());
    } else {
      typeNames.add(api.split('.')[0]);
    }
  }

  const hits = new Map<string, number>();
  const hit = (token: string, index: number) => {
    if (!hits.has(token)) hits.set(token, lineOf(masked, index));
  };
  const need = (token: string, index: number, ok: boolean) => {
    if (!ok) hit(token, index);
  };

  // キーワード
  for (const m of masked.matchAll(/(?<![\w$.@])([a-z]+)\b/g)) {
    if (KEYWORDS.has(m[1])) need(m[1], m.index ?? 0, keywords.has(m[1]));
  }
  for (const [kw, pattern] of Object.entries(CONTEXTUAL)) {
    for (const m of masked.matchAll(pattern)) need(kw, m.index ?? 0, keywords.has(kw));
  }
  for (const i of staticImports) need('import static', i, keywords.has('import static'));

  // 記号
  for (const m of masked.matchAll(/->/g)) {
    const i = m.index ?? 0;
    const before = masked.slice(0, i);
    const start = Math.max(
      before.lastIndexOf(';'),
      before.lastIndexOf('{'),
      before.lastIndexOf('}'),
    );
    // case の直後の1つだけを矢印とみなす（case 1 -> run(() -> 1) の2つ目はラムダ。M-6）
    const head = masked.slice(start + 1, i);
    const open = (head.match(/\(/g) ?? []).length - (head.match(/\)/g) ?? []).length;
    const isCase = /^\s*(?:case\b|default\b)/.test(head) && !head.includes('->') && open <= 0;
    if (isCase) need('->', i, keywords.has('->'));
    else need('lambda', i, keywords.has('lambda'));
  }
  for (const m of masked.matchAll(/::/g)) need('::', m.index ?? 0, keywords.has('::'));
  for (const m of masked.matchAll(/\?/g)) {
    const i = m.index ?? 0;
    const prev = masked.slice(0, i).trimEnd().slice(-1);
    if (prev !== '<' && prev !== ',') need('?:', i, keywords.has('?:'));
  }
  for (const m of masked.matchAll(/\[/g)) need('[]', m.index ?? 0, keywords.has('[]'));
  for (const m of masked.matchAll(/\]\s*\[/g)) need('[][]', m.index ?? 0, keywords.has('[][]'));
  for (const m of masked.matchAll(/\bfor\s*\(([^;()?]*?):/g))
    need('for-each', m.index ?? 0, keywords.has('for-each'));
  for (const m of masked.matchAll(/\b[A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*\s*<\s*(?:[A-Z?>])/g)) {
    need('<>', m.index ?? 0, keywords.has('<>'));
  }
  for (const m of masked.matchAll(/@\s*([A-Za-z_$][\w$]*)/g)) {
    if (m[1] === 'interface') continue;
    const token = `@${m[1]}`;
    need(token, m.index ?? 0, keywords.has(token) || keywords.has('annotation'));
  }
  for (const m of masked.matchAll(/\btry\s*\(/g)) {
    need('try-with-resources', m.index ?? 0, keywords.has('try-with-resources'));
  }

  // メソッドの呼び出し（static の連なり Type.a.b( と、インスタンスの .m(）
  for (const m of masked.matchAll(/\.\s*([A-Za-z_$][\w$]*)\s*\(/g)) {
    const i = m.index ?? 0;
    const chain = /((?<![\w$.)\]])[A-Za-z_$][\w$]*(?:\s*\.\s*[A-Za-z_$][\w$]*)*)\s*$/.exec(
      masked.slice(0, i),
    );
    const head = chain ? chain[1].split('.')[0].trim() : '';
    // new java.util.Random(…) のような、パッケージ名つきの生成は型の名前（最後の部分）で見る
    if (chain && /\bnew\s+$/.test(masked.slice(0, i - chain[0].length))) {
      if (isType(m[1]) && !declared.has(m[1]))
        need(m[1], i, typeNames.has(m[1]) || apis.has(m[1]) || apis.has(`new ${m[1]}`));
      continue;
    }
    if (chain && isType(head)) {
      const name = `${chain[1].replace(/\s+/g, '')}.${m[1]}`;
      const ok = declared.has(head) || apis.has(name);
      need(name, i, ok);
    } else {
      need(`.${m[1]}()`, i, declared.has(m[1]) || instanceNames.has(m[1]));
    }
  }

  // 全部大文字の型の生成（new URI(…)・new UUID(…)。M-6）
  for (const m of masked.matchAll(/\bnew\s+([A-Z][A-Z0-9_]*)\s*[(<]/g)) {
    const name = m[1];
    if (declared.has(name)) continue;
    need(name, m.index ?? 0, typeNames.has(name) || apis.has(name) || apis.has(`new ${name}`));
  }

  // 型として使った名前（. の後ろではない、大文字始まりで小文字を含む名前）
  for (const m of masked.matchAll(/(?<![\w$.@])([A-Z][\w$]*)/g)) {
    const name = m[1];
    if (!isType(name) || declared.has(name)) continue;
    need(name, m.index ?? 0, typeNames.has(name) || apis.has(name));
  }

  return [...hits.entries()]
    .map(([token, line]) => ({ token, line }))
    .sort((a, b) => a.line - b.line);
}

/** 第0〜N章の allow と allowExtra を合わせる */
export function allowFor(
  chapters: { number: number; allow: AllowSpec }[],
  chapter: number,
  extra: { api: string }[] = [],
): AllowSpec {
  const keywords: string[] = [];
  const apis: string[] = [];
  for (const c of chapters) {
    if (c.number > chapter) continue;
    keywords.push(...c.allow.keywords);
    apis.push(...c.allow.apis);
  }
  for (const e of extra) {
    keywords.push(e.api);
    apis.push(e.api);
  }
  return { keywords, apis };
}
