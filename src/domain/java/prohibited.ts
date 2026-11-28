// ブラウザ（teavm-javac）と JDK で結果が変わる、または動かない書き方（02-requirements.md 8-3）を見つける。
// content-verify（runtime: browser の問題で CI を落とす）と、ステップ画面の注意（F-RUN-7。判定は変えない）の
// 両方がこの1つを使う。コメントと文字列の中は見ない（%e と8進のエスケープだけは文字列の中を見る）
import { maskCommentsAndStrings, unescapeUnicode } from './strip.ts';

export type ProhibitedRule = {
  id: string;
  /** 画面と検証の出力に出す短い理由（「HashMap の順番」など） */
  label: string;
  /** 代わりの書き方 */
  instead: string;
};

export type ProhibitedHit = ProhibitedRule & { line: number };

export type ProhibitedOptions = {
  /** 判定のケースの数。2つ以上なら static なフィールド・static な Scanner も見る */
  caseCount?: number;
};

type Matcher = (masked: string, raw: string, options: ProhibitedOptions) => number[];

/** 正規表現が当たった位置（0始まり）を全部 */
function positions(re: RegExp, text: string): number[] {
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
  const out: number[] = [];
  for (let m = g.exec(text); m !== null; m = g.exec(text)) {
    out.push(m.index);
    if (m[0] === '') g.lastIndex++;
  }
  return out;
}

const re =
  (pattern: RegExp): Matcher =>
  (masked) =>
    positions(pattern, masked);

/** 文字列・文字のリテラルの中身（raw の範囲）ごとに test を当てる。masked で範囲を見つける（長さは同じ） */
function literalMatcher(test: (body: string) => boolean, quotes: ('"' | "'")[] = ['"']): Matcher {
  return (masked, raw) => {
    const out: number[] = [];
    const lit = /"""|"|'/g;
    for (let m = lit.exec(masked); m !== null; m = lit.exec(masked)) {
      const quote = m[0];
      const start = m.index + quote.length;
      const end = masked.indexOf(quote, start);
      if (end < 0) break;
      if (quotes.includes(quote[0] as '"' | "'") && test(raw.slice(start, end))) out.push(m.index);
      lit.lastIndex = end + quote.length;
    }
    return out;
  };
}

/** 文字列リテラルの中の %e（printf・String.format・formatted の指数表記） */
const exponentFormat = literalMatcher((body) => /%[-#+ 0,(]*\d*(?:\.\d+)?[eE]/.test(body));

/**
 * 文字列・文字のリテラルの8進のエスケープ（\0・\012）。teavm-javac の javac は、その直後の1文字を落とす
 * （2026-11-28 実測。"\036@@" が "\u001e@" になる）
 */
const octalEscape = literalMatcher((body) => /(?<!\\)(?:\\\\)*\\[0-7]/.test(body), ['"', "'"]);

/** new Scanner(System.in) 以外の System.in */
const systemIn: Matcher = (masked) => {
  const all = positions(/\bSystem\s*\.\s*in\b/, masked);
  const ok = new Set(
    positions(/\bnew\s+Scanner\s*\(\s*System\s*\.\s*in\s*\)/, masked).map(
      (p) => p + masked.slice(p).search(/System/),
    ),
  );
  return all.filter((p) => !ok.has(p));
};

/** catch の変数をそのまま表示する（println(e) など） */
const printException: Matcher = (masked) => {
  const out: number[] = [];
  const names = new Set<string>();
  for (const m of masked.matchAll(/\bcatch\s*\(\s*(?:final\s+)?[\w.$|\s]+?\s+(\w+)\s*\)/g))
    names.add(m[1]);
  for (const name of names) {
    out.push(
      ...positions(new RegExp(`\\b(?:print|println|printf)\\s*\\(\\s*${name}\\s*\\)`), masked),
    );
    out.push(...positions(new RegExp(`\\+\\s*${name}\\b(?!\\s*\\.)`), masked));
  }
  return out;
};

/** 拡張 for で回しているリストを、その中（ファイルのどこか）で remove する */
const removeInForEach: Matcher = (masked) => {
  const out: number[] = [];
  for (const m of masked.matchAll(
    /\bfor\s*\(\s*(?:final\s+)?[\w<>[\],.?\s]+?\s+\w+\s*:\s*(\w+)\s*\)/g,
  )) {
    out.push(...positions(new RegExp(`\\b${m[1]}\\s*\\.\\s*remove\\s*\\(`), masked));
  }
  return out;
};

/** キャストした結果の変数を、そのあと一度も使わない（teavm-javac では ClassCastException が出ない） */
const unusedCast: Matcher = (masked) => {
  const out: number[] = [];
  for (const m of masked.matchAll(
    /\b(\w+)\s*=\s*\(\s*[A-Z][\w.]*(?:<[^<>]*>)?(?:\s*\[\s*\])*\s*\)\s*[\w.]+\s*;/g,
  )) {
    const uses = positions(new RegExp(`\\b${m[1]}\\b`), masked).length;
    if (uses <= 1) out.push(m.index ?? 0);
  }
  return out;
};

/** static な Scanner、static なフィールド（定数 static final は除く） */
const staticState: Matcher = (masked, _raw, options) => {
  if ((options.caseCount ?? 1) < 2) return [];
  return positions(
    /\bstatic\s+(?!final\b|class\b|record\b|interface\b|enum\b|void\b|abstract\b|sealed\b|non-sealed\b)(?:[\w$.]+(?:<[^;{}()=]*>)?(?:\s*\[\s*\])*)\s+[\w$]+\s*(?:=|;|,)/,
    masked,
  );
};

const RULES: [ProhibitedRule, Matcher][] = [
  [
    {
      id: 'hash-order',
      label: 'HashMap・HashSet・Map.of・Set.of の順番',
      instead: 'TreeMap・LinkedHashMap・TreeSet',
    },
    re(/\b(?:HashMap|HashSet)\b|\b(?:Map|Set)\s*\.\s*(?:of|ofEntries)\s*\(/),
  ],
  [
    { id: 'random', label: 'Random・Math.random の値の列', instead: '決まった配列・文字列' },
    re(/\bRandom\b|\bMath\s*\.\s*random\s*\(|\bThreadLocalRandom\b/),
  ],
  [
    {
      id: 'exception-message',
      label: '例外のメッセージ（getMessage など）',
      instead: 'getClass().getSimpleName()',
    },
    (masked, raw, o) => [
      ...positions(/\.\s*(?:getMessage|getLocalizedMessage|printStackTrace)\s*\(/, masked),
      ...printException(masked, raw, o),
    ],
  ],
  [
    { id: 'format-exponent', label: 'printf・String.format の %e', instead: '%.2f' },
    exponentFormat,
  ],
  [
    {
      id: 'files',
      label: 'ファイルの読み書き（Files・FileReader など）',
      instead: '手元課題（第7章）',
    },
    re(
      /\b(?:Files|Paths|FileReader|FileWriter|FileInputStream|FileOutputStream|RandomAccessFile)\b|\bPath\s*\.\s*of\s*\(|\bjava\s*\.\s*nio\s*\.\s*file\b/,
    ),
  ],
  [
    { id: 'system-in', label: 'new Scanner(System.in) 以外の System.in', instead: 'Scanner' },
    systemIn,
  ],
  [
    { id: 'current-time', label: '現在の時刻', instead: '決まった日付' },
    re(
      /\bSystem\s*\.\s*(?:currentTimeMillis|nanoTime)\s*\(|\b(?:LocalDate|LocalDateTime|LocalTime|Instant|ZonedDateTime|OffsetDateTime|YearMonth|Year|Clock)\s*\.\s*now\s*\(|\bnew\s+Date\s*\(\s*\)/,
    ),
  ],
  [
    { id: 'environment', label: '実行環境の情報・リフレクション', instead: '—' },
    re(
      /\bSystem\s*\.\s*(?:getProperty|getProperties|getenv)\s*\(|\bRuntime\b|\bClass\s*\.\s*forName\s*\(|\.\s*getDeclared(?:Method|Field|Constructor)s?\s*\(|\.\s*get(?:Methods|Fields|Constructors)\s*\(|\bjava\s*\.\s*lang\s*\.\s*reflect\b/,
    ),
  ],
  [
    { id: 'hash-code', label: 'hashCode() の値', instead: 'toString を上書き' },
    re(/\.\s*hashCode\s*\(\s*\)|\bSystem\s*\.\s*identityHashCode\s*\(/),
  ],
  [
    { id: 'thread-exit', label: 'Thread・Thread.sleep・System.exit', instead: '—' },
    re(/\bThread\b|\bSystem\s*\.\s*exit\s*\(/),
  ],
  [
    { id: 'io-class', label: 'IO クラス（IO.println など）', instead: 'System.out.println' },
    re(/\bIO\s*\.\s*\w+\s*\(/),
  ],
  [
    {
      id: 'remove-in-foreach',
      label: '拡張 for の中で、そのリストを remove',
      instead: 'removeIf、新しいリスト',
    },
    removeInForEach,
  ],
  [{ id: 'unused-cast', label: '結果を使わないキャスト', instead: '結果を必ず使う' }, unusedCast],
  [
    {
      id: 'octal-escape',
      label: '文字列・文字の8進のエスケープ（\\0 など）',
      instead: '\\u0000 などの \\u の形',
    },
    octalEscape,
  ],
  [
    {
      id: 'tiny-double',
      label: '極端に小さい小数（double は約 1e-308 未満、float は約 1e-38 未満）の表示',
      instead: 'printf の %.2f など',
    },
    re(
      /\b(?:Double|Float)\s*\.\s*(?:MIN_VALUE|MIN_NORMAL)\b|\bMath\s*\.\s*nextUp\s*\(|\b\d+(?:\.\d*)?[eE]-(?:3(?:0[89]|[1-9]\d)|[4-9]\d\d)\b|\b\d+(?:\.\d*)?[eE]-(?:3[89]|[4-9]\d)[fF]\b/,
    ),
  ],
  [
    {
      id: 'static-state',
      label: 'static なフィールド・static な Scanner（ケースが2つ以上）',
      instead: 'main の中で作る',
    },
    staticState,
  ],
];

export const PROHIBITED_RULES: ProhibitedRule[] = RULES.map(([rule]) => rule);

function lineOf(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text[i] === '\n') line++;
  return line;
}

/** ブラウザで使わない書き方を探す。同じ規則は最初の1か所だけ返す */
export function findProhibited(source: string, options: ProhibitedOptions = {}): ProhibitedHit[] {
  const raw = unescapeUnicode(source);
  const masked = maskCommentsAndStrings(raw);
  const hits: ProhibitedHit[] = [];
  for (const [rule, match] of RULES) {
    const found = match(masked, raw, options);
    if (found.length > 0) hits.push({ ...rule, line: lineOf(masked, Math.min(...found)) });
  }
  return hits;
}
