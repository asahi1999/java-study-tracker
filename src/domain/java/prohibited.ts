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

// static なフィールド・static な Scanner は見ない。判定は実行の単位ごとに状態を新しくするので、
// ブラウザ・手元・CI のどれでも「java Main.java」で1回ずつ動かしたのと同じになる（コードレビュー 2〜4a H-1）

type Matcher = (masked: string, raw: string) => number[];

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

/**
 * 文字列リテラルの中の %e・%g・%a（printf・String.format・formatted の指数表記など）。
 * teavm は %g・%a で「Unknown format conversion」で止まる（コードレビュー 2〜4a M-5）
 */
const exponentFormat = literalMatcher((body) => /%[-#+ 0,(]*\d*(?:\.\d+)?[eEgGaA]/.test(body));

/**
 * 文字列・文字のリテラルの8進のエスケープ（\0・\012）。teavm-javac の javac は、その直後の1文字を落とす
 * （2026-11-28 実測。"\036@@" が "\u001e@" になる）
 */
const octalEscape = literalMatcher((body) => /(?<!\\)(?:\\\\)*\\[0-7]/.test(body), ['"', "'"]);

/** new Scanner(System.in) 以外の System.in */
const systemIn: Matcher = (masked) => {
  const all = positions(/\bSystem\s*\.\s*in\b/, masked);
  const ok = new Set(
    positions(
      /\bnew\s+(?:java\s*\.\s*util\s*\.\s*)?Scanner\s*\(\s*System\s*\.\s*in\s*\)/,
      masked,
    ).map((p) => p + masked.slice(p).search(/System/)),
  );
  return all.filter((p) => !ok.has(p));
};

/**
 * catch の変数を文字にする（println(e)・printf("%s", e)・e + ""・"" + e・e.toString()・String.valueOf(e)）。
 * 例外の文字にはメッセージが入り、ブラウザと JDK で違う（コードレビュー 2〜4a M-5）
 */
const printException: Matcher = (masked) => {
  const out: number[] = [];
  const names = new Set<string>();
  for (const m of masked.matchAll(/\bcatch\s*\(\s*(?:final\s+)?[\w.$|\s]+?\s+(\w+)\s*\)/g))
    names.add(m[1]);
  for (const name of names) {
    const n = `\\b${name}\\b(?!\\s*\\.)`;
    out.push(
      ...positions(
        new RegExp(`\\b(?:print|println|printf|format|formatted)\\s*\\([^;]*?${n}`),
        masked,
      ),
      ...positions(new RegExp(`(?<![+])\\+\\s*${n}`), masked),
      ...positions(new RegExp(`${n}\\s*\\+(?![+=])`), masked),
      ...positions(new RegExp(`\\b${name}\\s*\\.\\s*toString\\s*\\(`), masked),
      ...positions(new RegExp(`\\bString\\s*\\.\\s*valueOf\\s*\\(\\s*${n}`), masked),
    );
  }
  return out;
};

/** 拡張 for で回しているリストを、その中（ファイルのどこか）で remove する */
const removeInForEach: Matcher = (masked) => {
  const out: number[] = [];
  for (const m of masked.matchAll(
    /\bfor\s*\(\s*(?:final\s+)?[\w<>[\],.?\s]+?\s+\w+\s*:\s*(?:this\s*\.\s*)?(\w+)\s*\)/g,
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

/**
 * HashMap・HashSet などの順番に頼る書き方。
 * groupingBy・toMap は、順番の決まる Map（TreeMap・LinkedHashMap）を作る式を渡していれば当てない
 */
const hashOrder: Matcher = (masked) => [
  ...positions(
    /\b(?:HashMap|HashSet|ConcurrentHashMap)\b|\b(?:Map|Set)\s*\.\s*(?:of|ofEntries|copyOf)\s*\(|\bCollectors\s*\.\s*(?:toSet|toUnmodifiableSet|toUnmodifiableMap)\s*\(/,
    masked,
  ),
  ...positions(/\bCollectors\s*\.\s*(?:groupingBy|toMap)\s*\(/, masked).filter((at) => {
    const statement = masked.slice(
      at,
      masked.indexOf(';', at) === -1 ? undefined : masked.indexOf(';', at),
    );
    return !/\b(?:TreeMap|LinkedHashMap)\s*(?:<[^;]*?>)?\s*::\s*new\b|\bnew\s+(?:TreeMap|LinkedHashMap)\b/.test(
      statement,
    );
  }),
];

const RULES: [ProhibitedRule, Matcher][] = [
  [
    {
      id: 'hash-order',
      label: 'HashMap・HashSet・Map.of・Set.of・Collectors.toSet などの順番',
      instead: 'TreeMap・LinkedHashMap・TreeSet',
    },
    hashOrder,
  ],
  [
    {
      id: 'random',
      label: 'Random・Math.random・Collections.shuffle の値の列',
      instead: '決まった配列・文字列',
    },
    re(
      /\b(?:Random|ThreadLocalRandom|SplittableRandom|SecureRandom|RandomGenerator)\b|\b(?:Math|StrictMath)\s*\.\s*random\s*\(|\bCollections\s*\.\s*shuffle\s*\(/,
    ),
  ],
  [
    {
      id: 'exception-message',
      label: '例外のメッセージ（getMessage など）',
      instead: 'getClass().getSimpleName()',
    },
    (masked, raw) => [
      ...positions(/\.\s*(?:getMessage|getLocalizedMessage|printStackTrace)\s*\(/, masked),
      ...printException(masked, raw),
    ],
  ],
  [
    { id: 'format-exponent', label: 'printf・String.format の %e・%g・%a', instead: '%.2f' },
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
      /\bSystem\s*\.\s*(?:currentTimeMillis|nanoTime)\s*\(|\b(?:LocalDate|LocalDateTime|LocalTime|Instant|ZonedDateTime|OffsetDateTime|YearMonth|Year|Clock)\s*\.\s*now\s*\(|\bnew\s+(?:java\s*\.\s*util\s*\.\s*)?Date\s*\(\s*\)/,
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
];

export const PROHIBITED_RULES: ProhibitedRule[] = RULES.map(([rule]) => rule);

function lineOf(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text[i] === '\n') line++;
  return line;
}

/** ブラウザで使わない書き方を探す。同じ規則は最初の1か所だけ返す */
export function findProhibited(source: string): ProhibitedHit[] {
  const raw = unescapeUnicode(source);
  const masked = maskCommentsAndStrings(raw);
  const hits: ProhibitedHit[] = [];
  for (const [rule, match] of RULES) {
    const found = match(masked, raw);
    if (found.length > 0) hits.push({ ...rule, line: lineOf(masked, Math.min(...found)) });
  }
  return hits;
}

/** 既定の toString（Hero@1b6d3586・配列の [I@17046283・[Ljava.lang.String;@…）に見える文字 */
export const DEFAULT_TO_STRING_RE = /\b[A-Z][\w$]*@[0-9a-f]{5,}\b|;@[0-9a-f]{5,}\b/;

export const DEFAULT_TO_STRING_RULE: ProhibitedRule = {
  id: 'default-to-string',
  label: '配列・オブジェクトをそのまま表示した文字（[I@1b6d3586 など）',
  instead: 'Arrays.toString・toString を上書き',
};

/**
 * 実行の出力から、ブラウザと本物で変わる文字を探す（コードから見つけにくい println(配列) など。コードレビュー 2〜4a M-5）。
 * 当たれば行は 0（コードの行は分からない）
 */
export function findOutputHazards(outputs: string[]): ProhibitedHit[] {
  return outputs.some((o) => DEFAULT_TO_STRING_RE.test(o))
    ? [{ ...DEFAULT_TO_STRING_RULE, line: 0 }]
    : [];
}
