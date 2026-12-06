// 手元で実行する1ファイル JqCheck.java（設計書 5-6、F-STEP-10）。作るのと、貼られた出力を読むのと。
// 中身の順番（学習者のコードの行番号がいつも「+2」になるように並べる）
//  1行目: import module java.base; と、学習者・配るファイル・テストの import 文を1行にまとめたもの
//  2行目: class JqCheck { public static void main(String[] a) { JqRun.main(a); } }
//  3行目から: 学習者のコード。import 文は同じ長さの空白にして、行と列を変えない。
//            compact は3行目の頭に「final class Main { 」を、最後に改行と } を足して包む
//  そのあと: 配るファイル、JqProblemTests、ハーネス（JDK 版）、JqCases、JqEntry（一番外の public は空白にする）
// ハーネスの import は書かない（1行目の import module java.base; で足りる。単独の import にすると、
// 学習者のクラスと同じ名前のときにぶつかるため）。class の形でも import module java.base; を置く（設計からの変更。06-impl-notes.md）

import type {
  CaseResult,
  CheckResult,
  Diagnostic,
  RunJob,
  RunResult,
  RuntimeErrorInfo,
  StageResult,
} from '../../runtime/java/JavaRunner.ts';
import {
  generateJqCases,
  generateJqEntry,
  type HarnessSources,
  hasMainWithArgs,
} from './harness.ts';
import { checkStep, type JqEvent, lastRun, parseProtocol, summarize } from './protocol.ts';
import { maskCommentsAndStrings } from './strip.ts';

export const JQ_CHECK_FILE = 'JqCheck.java';
/** 学習者のコードの1行目が JqCheck.java の何行目か */
export const JQ_CHECK_LEARNER_START = 3;
export const JQ_CHECK_ENTRY =
  'class JqCheck { public static void main(String[] a) { JqRun.main(a); } }';
export const JQ_CHECK_MODULE_IMPORT = 'import module java.base;';
export const JQ_CHECK_COMPACT_OPEN = 'final class Main { ';

export type JqCheckSegment = {
  origin: Diagnostic['origin'];
  /** 元のファイルの名前（Main.java・Pos.java・JqProblemTests.java・JqRun.java など） */
  file: string;
  /** JqCheck.java の行（1始まり、両端を含む） */
  from: number;
  to: number;
};

/** 1行目にまとめた学習者の import が、元はどこにあったか */
export type MovedImport = {
  /** 1行目の列（1始まり、両端を含む） */
  from: number;
  to: number;
  /** 元の行・列（1始まり） */
  line: number;
  column: number;
};

export type JqCheckFile = {
  source: string;
  /** 1行目に移した学習者の import */
  learnerImports: MovedImport[];
  /** 学習者のコードの短いハッシュ（hello に入る。貼られた出力が今のコードのものか見分ける） */
  codeHash: string;
  /** 学習者のコードの行数 */
  learnerLines: number;
  /** 学習者の1行目の前に足した文字数（compact は「final class Main { 」の分） */
  learnerFirstLineShift: number;
  segments: JqCheckSegment[];
};

const IMPORT_RE = /(^|[^\w$.])import\s[^;{}]*;/g;

/** import 文を取り出し、元の場所は同じ長さの空白にする（行と列を変えない）。positions は元の行・列（1始まり） */
export function extractImports(src: string): {
  imports: string[];
  positions: { line: number; column: number }[];
  rest: string;
} {
  const masked = maskCommentsAndStrings(src);
  const chars = src.split('');
  const imports: string[] = [];
  const positions: { line: number; column: number }[] = [];
  IMPORT_RE.lastIndex = 0;
  for (let m = IMPORT_RE.exec(masked); m !== null; m = IMPORT_RE.exec(masked)) {
    const start = m.index + m[1].length;
    const end = m.index + m[0].length;
    imports.push(src.slice(start, end).replace(/\s+/g, ' '));
    const before = src.slice(0, start);
    positions.push({
      line: before.split('\n').length,
      column: start - before.lastIndexOf('\n'),
    });
    for (let i = start; i < end; i++) if (chars[i] !== '\n' && chars[i] !== '\r') chars[i] = ' ';
  }
  return { imports, positions, rest: chars.join('') };
}

/** 短いハッシュ（FNV-1a 32bit の16進。改行の違いは無視） */
export function codeHash(code: string): string {
  let h = 0x811c9dc5;
  const text = code.replace(/\r\n/g, '\n');
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** 一番外（{ } の外）の public を空白にする（1つのファイルに並べるため。行と列は変えない） */
export function blankTopLevelPublic(src: string): string {
  const masked = maskCommentsAndStrings(src);
  const chars = src.split('');
  let depth = 0;
  for (let i = 0; i < masked.length; i++) {
    const c = masked[i];
    if (c === '{') depth++;
    else if (c === '}') depth = Math.max(0, depth - 1);
    else if (
      depth === 0 &&
      c === 'p' &&
      masked.startsWith('public', i) &&
      !/[\w$]/.test(masked[i - 1] ?? ' ') &&
      !/[\w$]/.test(masked[i + 6] ?? ' ')
    ) {
      for (let k = i; k < i + 6; k++) chars[k] = ' ';
      i += 5;
    }
  }
  return chars.join('');
}

const lineCount = (text: string) => text.split('\n').length;
const withoutTrailingNewline = (text: string) => text.replace(/\r?\n$/, '');

/** 判定用のファイル一式を、1つの JqCheck.java にまとめる */
export function buildJqCheckFile(job: RunJob, harness: HarnessSources): JqCheckFile {
  const main = job.learnerFiles.find((f) => f.path === 'Main.java') ?? job.learnerFiles[0];
  const code = (main?.content ?? '').replace(/\r\n/g, '\n');
  const learner = extractImports(code);
  const tests =
    job.testsJava === null ? [] : [{ path: 'JqProblemTests.java', content: job.testsJava }];
  const others = [...job.givenFiles, ...tests].map((f) => {
    const ex = extractImports(f.content.replace(/\r\n/g, '\n'));
    return { path: f.path, imports: ex.imports, content: blankTopLevelPublic(ex.rest) };
  });

  const imports: string[] = [JQ_CHECK_MODULE_IMPORT];
  const learnerImports: MovedImport[] = [];
  let column = JQ_CHECK_MODULE_IMPORT.length + 2;
  const add = (imp: string, from?: { line: number; column: number }) => {
    if (imports.includes(imp)) return;
    imports.push(imp);
    if (from) learnerImports.push({ from: column, to: column + imp.length - 1, ...from });
    column += imp.length + 1;
  };
  learner.imports.forEach((imp, i) => add(imp, learner.positions[i]));
  for (const o of others) for (const imp of o.imports) add(imp);

  const lines: string[] = [imports.join(' '), JQ_CHECK_ENTRY];
  const segments: JqCheckSegment[] = [];
  const push = (origin: Diagnostic['origin'], file: string, text: string) => {
    const from = lines.length + 1;
    const body = withoutTrailingNewline(text);
    lines.push(...body.split('\n'));
    segments.push({ origin, file, from, to: lines.length });
  };

  const learnerBody = withoutTrailingNewline(learner.rest);
  const compact = job.source === 'compact';
  push('learner', 'Main.java', compact ? `${JQ_CHECK_COMPACT_OPEN}${learnerBody}\n}` : learnerBody);
  for (const o of others)
    push(o.path === 'JqProblemTests.java' ? 'tests' : 'given', o.path, o.content);
  for (const h of harness.files) {
    push('harness', h.path, blankTopLevelPublic(extractImports(h.content).rest));
  }
  push(
    'harness',
    'JqCases.java',
    generateJqCases({
      step: job.stepId,
      rev: job.rev,
      source: job.source,
      stdin: job.stdin,
      // 1つのファイルなので、スタックトレースのファイル名はどれも JqCheck.java（行で学習者のコードか見分ける）
      learnerFileNames: [JQ_CHECK_FILE],
      stages: job.stages,
      hasTests: job.testsJava !== null,
      codeHash: codeHash(code),
    }),
  );
  push('harness', 'JqEntry.java', generateJqEntry(job.source, compact && hasMainWithArgs(code)));

  return {
    source: `${lines.join('\n')}\n`,
    learnerImports,
    codeHash: codeHash(code),
    learnerLines: lineCount(withoutTrailingNewline(code)),
    learnerFirstLineShift: compact ? JQ_CHECK_COMPACT_OPEN.length : 0,
    segments,
  };
}

export type JqCheckPosition = {
  origin: Diagnostic['origin'];
  file: string;
  line: number;
  column: number;
};

/** JqCheck.java の行・列（1始まり。列が分からなければ 0）を、元のファイルの位置に直す */
export function locateInJqCheck(file: JqCheckFile, line: number, column = 0): JqCheckPosition {
  // 1行目にまとめた学習者の import は、元の行に戻す
  if (line === 1 && column > 0) {
    const imp = file.learnerImports.find((i) => column >= i.from && column <= i.to);
    if (imp)
      return {
        origin: 'learner',
        file: 'Main.java',
        line: imp.line,
        column: imp.column + (column - imp.from),
      };
  }
  const learnerEnd = JQ_CHECK_LEARNER_START + file.learnerLines - 1;
  if (line >= JQ_CHECK_LEARNER_START && line <= learnerEnd) {
    const l = line - (JQ_CHECK_LEARNER_START - 1);
    const shift = l === 1 ? file.learnerFirstLineShift : 0;
    return {
      origin: 'learner',
      file: 'Main.java',
      line: l,
      column: column > 0 ? Math.max(1, column - shift) : 0,
    };
  }
  const seg = file.segments.find((s) => line >= s.from && line <= s.to);
  if (seg?.origin === 'learner') {
    // compact の最後に足した } の行は、学習者のコードの最後の行にする
    return {
      origin: 'learner',
      file: 'Main.java',
      line: Math.max(1, file.learnerLines),
      column: 0,
    };
  }
  if (seg) return { origin: seg.origin, file: seg.file, line: line - seg.from + 1, column };
  return { origin: 'harness', file: JQ_CHECK_FILE, line, column };
}

export type RawJavacDiagnostic = Omit<Diagnostic, 'origin'>;

/**
 * javac のエラー出力（File.java:3: error: msg ＋ ソースの行 ＋ ^ の行 ＋ 詳しい説明）を読む。
 * 貼られた出力なので、前にフォルダの名前（/home/... や C:\...）が付いていてもよい。日本語の JDK（エラー:）も読む
 */
export function parseJavacText(text: string): RawJavacDiagnostic[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const header = /^(?:.*[\\/])?([^\\/\s:]+\.java):(\d+): (error|warning|エラー|警告): (.*)$/;
  const result: RawJavacDiagnostic[] = [];
  for (let i = 0; i < lines.length; i++) {
    const m = header.exec(lines[i]);
    if (!m) continue;
    let column = 0;
    const details: string[] = [];
    let k = i + 1;
    for (; k < lines.length && !header.test(lines[k]); k++) {
      if (column === 0 && /^\s*\^\s*$/.test(lines[k])) {
        column = lines[k].indexOf('^') + 1;
      } else if (column > 0 && /^\s{2,}\S/.test(lines[k])) {
        details.push(lines[k]);
      } else if (column > 0) {
        break;
      }
    }
    result.push({
      file: m[1],
      line: Number(m[2]),
      column,
      severity: m[3] === 'warning' || m[3] === '警告' ? 'warning' : 'error',
      message: [m[4], ...details].join('\n'),
    });
    i = k - 1;
  }
  return result;
}

/** 貼られた出力を読んだ結果 */
export type LocalReading =
  | {
      kind: 'result';
      result: RunResult;
      /** old-rev = 古い版の問題で作った JqCheck.java の結果 */
      check: 'same' | 'old-rev';
      rev: number;
      /** 今のエディタのコードと違うコードで作った JqCheck.java の結果（行がずれることがある） */
      staleCode: boolean;
    }
  /** 2回分の出力が混ざっている（hello と done の問題・版が違う） */
  | { kind: 'mixed' }
  /** JDK 25 より古い JDK で動かしたらしい */
  | { kind: 'old-jdk' }
  /** 別の問題の JqCheck.java の出力。記録しない */
  | { kind: 'other-step'; step: string }
  /** コンパイルエラー（問題 ID が入らないので、表示と図鑑の発見だけにする） */
  | { kind: 'compile-error'; result: Extract<RunResult, { kind: 'compile-error' }> }
  /** 判定の行が最後（done）まで無い。無限ループで止めた・途中までしか貼っていない など */
  | { kind: 'unfinished'; check: 'same' | 'old-rev' }
  /** 判定の行もコンパイルエラーも見つからない */
  | { kind: 'nothing' };

function mapError(
  e: { type: string; line: number | null; file: string | null } | null | undefined,
  file: JqCheckFile,
): RuntimeErrorInfo | null {
  if (!e) return null;
  if (e.line === null || e.line <= 0)
    return { type: e.type, line: null, file: null, message: null };
  const pos = locateInJqCheck(file, e.line);
  // 学習者と配るファイルの行だけを出す（判定用のコードの行は学習者に意味が無い）
  if (pos.origin === 'learner' || pos.origin === 'given')
    return { type: e.type, line: pos.line, file: pos.file, message: null };
  return { type: e.type, line: null, file: null, message: null };
}

type CaseEv = Extract<JqEvent, { t: 'case' }>;
type CheckEv = Extract<JqEvent, { t: 'check' }>;

/** Windows の JDK では学習者の println が \r\n を出す。表示を \n にそろえる（判定は JqText が同じことをする） */
function lf<T extends string | null | undefined>(s: T): T {
  return (typeof s === 'string' ? s.replace(/\r\n/g, '\n') : s) as T;
}

function toCase(e: CaseEv, file: JqCheckFile): CaseResult {
  return {
    stage: e.stage,
    index: e.i,
    name: e.name,
    ok: e.ok,
    expected: lf(e.expected) ?? null,
    actual: lf(e.actual) ?? '',
    error: mapError(e.error, file),
  };
}

function toCheck(e: CheckEv, file: JqCheckFile): CheckResult {
  return {
    stage: e.stage,
    name: e.name,
    ok: e.ok,
    expected: lf(e.expected) ?? null,
    actual: lf(e.actual) ?? null,
    error: mapError(e.error, file),
  };
}

/**
 * 手元（java JqCheck.java）の出力を読む（設計書 5-4・5-6）。
 * 問題 ID が今の問題と違えば記録しない。同じで rev だけ違えば記録する（古い版の結果と知らせる）
 */
export function readLocalOutput(
  text: string,
  file: JqCheckFile,
  stepId: string,
  rev: number,
): LocalReading {
  const normalized = text.replace(/\r\n/g, '\n');
  // 2回分の出力が続いていたら、最後の1回分だけを読む。最後の hello のあとにコンパイルエラーがあれば、
  // そのあとでもう一度動かしてコンパイルエラーになったもの
  const helloAt = lastHelloIndex(normalized);
  const after = helloAt < 0 ? normalized : normalized.slice(helloAt);
  const laterCompile = helloAt >= 0 && parseJavacText(after).some((d) => d.severity === 'error');
  const parsed = parseProtocol(laterCompile ? '' : after);
  const summary = summarize(lastRun(parsed.events));
  const check = checkStep(summary, stepId, rev);
  if (check === 'mixed') return { kind: 'mixed' };
  if (check === 'other-step') {
    return { kind: 'other-step', step: summary.done?.step ?? summary.hello?.step ?? '' };
  }
  if (check === 'unknown') {
    const compileText = laterCompile ? after : normalized;
    if (looksLikeOldJdk(compileText, file)) return { kind: 'old-jdk' };
    const raw = parseJavacText(compileText).filter((d) => d.severity === 'error');
    if (raw.length === 0) return { kind: 'nothing' };
    const diagnostics: Diagnostic[] = raw.map((d) => {
      const pos = locateInJqCheck(file, d.line, d.column);
      return {
        file: pos.file,
        line: pos.line,
        column: pos.column,
        severity: d.severity,
        message: d.message,
        origin: pos.origin,
      };
    });
    return { kind: 'compile-error', result: { kind: 'compile-error', diagnostics } };
  }
  const staleCode = summary.hello?.code !== undefined && summary.hello.code !== file.codeHash;
  const pastedRev = summary.done?.rev ?? summary.hello?.rev ?? rev;
  const stages: StageResult[] = summary.stages.map((s) => ({
    stage: s.stage,
    passed: s.passed,
    total: s.total,
    cases: s.cases.map((c) => toCase(c, file)),
    checks: s.checks.map((c) => toCheck(c, file)),
  }));
  if (summary.done) {
    const asIs = summary.asIs ? toCase(summary.asIs, file) : null;
    return {
      kind: 'result',
      check,
      rev: pastedRev,
      staleCode,
      result: {
        kind: 'judged',
        stages,
        passed: summary.done.passed,
        total: summary.done.total,
        asIs,
        displayOutput: asIs?.actual ?? '',
        stderr: '',
        ms: 0,
      },
    };
  }
  if (summary.limit) {
    return {
      kind: 'result',
      check,
      rev: pastedRev,
      staleCode,
      result: { kind: 'output-limit', partialOutput: summary.asIs?.actual ?? '' },
    };
  }
  return { kind: 'unfinished', check };
}

/** 最後の hello の判定の行が始まる位置（無ければ -1） */
function lastHelloIndex(text: string): number {
  const re = /^[^\S\n]*[^\s@]?@@jq \{"t":"hello"/gm;
  let last = -1;
  for (let m = re.exec(text); m !== null; m = re.exec(text)) last = m.index;
  return last;
}

/**
 * JDK 25 より古い JDK で動かしたらしいか。1行目の import module java.base; は JDK 25 から。
 * 学習者の import の外の1行目のエラー（JDK 21 は文法のエラー、23・24 はプレビューのエラー）、クラスファイルの版の違い、
 * ソースファイルのまま実行が無い JDK（8）
 */
function looksLikeOldJdk(text: string, file: JqCheckFile): boolean {
  if (
    /class file has wrong version|UnsupportedClassVersionError|Could not find or load main class JqCheck|メイン・クラスJqCheck\.javaを検出/.test(
      text,
    )
  )
    return true;
  return parseJavacText(text).some(
    (d) =>
      d.severity === 'error' &&
      d.line === 1 &&
      !file.learnerImports.some((i) => d.column >= i.from && d.column <= i.to),
  );
}
