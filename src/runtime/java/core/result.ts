// 実行の結果（標準出力・標準エラー・終わり方）を、画面が使う RunResult にする（設計書 4-3・5-4）。
// ブラウザ（teavmRunner）と content-verify（JDK・teavm）の両方が使う。

import type { Assembled } from '../../../domain/java/harness.ts';
import {
  type CaseEvent,
  type CheckEvent,
  parseProtocol,
  summarize,
} from '../../../domain/java/protocol.ts';
import { toLearnerPosition } from '../../../domain/java/wrap.ts';
import type {
  CaseResult,
  CheckResult,
  Diagnostic,
  RunResult,
  RuntimeErrorInfo,
  StageResult,
} from '../JavaRunner.ts';
import type { CrashKind, RawDiagnostic } from './messages.ts';

export type RunEnd =
  | { kind: 'exit'; code: number }
  | { kind: 'timeout' }
  | { kind: 'limit' }
  | { kind: 'crash'; crash: CrashKind; message: string };

export type RawRun = {
  stdout: string;
  stderr: string;
  end: RunEnd;
  ms: number;
};

const PARTIAL_LINES = 200;

/** 途中までの出力（最後の200行） */
export function tailLines(text: string, count = PARTIAL_LINES): string {
  const lines = text.split('\n');
  const endsWithNewline = text.endsWith('\n');
  const body = endsWithNewline ? lines.slice(0, -1) : lines;
  if (body.length <= count) return text;
  return body.slice(-count).join('\n') + (endsWithNewline ? '\n' : '');
}

function toCase(e: CaseEvent): CaseResult {
  return {
    stage: e.stage,
    index: e.i,
    name: e.name,
    ok: e.ok,
    expected: e.expected ?? null,
    actual: e.actual ?? '',
    error: e.error
      ? { type: e.error.type, line: e.error.line, file: e.error.file, message: null }
      : null,
  };
}

function toCheck(e: CheckEvent): CheckResult {
  return {
    stage: e.stage,
    name: e.name,
    ok: e.ok,
    expected: e.expected ?? null,
    actual: e.actual ?? null,
    error: e.error
      ? { type: e.error.type, line: e.error.line, file: e.error.file, message: null }
      : null,
  };
}

const CRASH_TYPE: Record<CrashKind, string> = {
  'stack-overflow': 'java.lang.StackOverflowError',
  'out-of-memory': 'java.lang.OutOfMemoryError',
  unknown: 'unknown',
};

export function buildRunResult(raw: RawRun, timeoutMs: number): RunResult {
  // ブラウザ・JDK の実行では U+001E のある行だけを判定の行にする（貼り付けは別。コードレビュー 1a L-2）
  const parsed = parseProtocol(raw.stderr, { requireRs: true });
  const summary = summarize(parsed.events);
  const stages: StageResult[] = summary.stages.map((s) => ({
    stage: s.stage,
    passed: s.passed,
    total: s.total,
    cases: s.cases.map(toCase),
    checks: s.checks.map(toCheck),
  }));
  const partialOutput = tailLines(raw.stdout);

  if (summary.done && raw.end.kind === 'exit') {
    const asIs = summary.asIs ? toCase(summary.asIs) : null;
    return {
      kind: 'judged',
      stages,
      passed: summary.done.passed,
      total: summary.done.total,
      asIs,
      displayOutput: asIs?.actual ?? '',
      stderr: parsed.text,
      ms: raw.ms,
    };
  }
  if (raw.end.kind === 'timeout') {
    return {
      kind: 'timeout',
      partialOutput,
      doneStages: stages.filter((s) => summary.finishedStages.includes(s.stage)),
      timeoutMs,
    };
  }
  if (summary.limit || raw.end.kind === 'limit') return { kind: 'output-limit', partialOutput };
  if (raw.end.kind === 'crash') {
    const error: RuntimeErrorInfo = {
      type: CRASH_TYPE[raw.end.crash],
      line: null,
      file: null,
      message: raw.end.message,
    };
    return { kind: 'crash', error, partialOutput };
  }
  // done が来ないまま終わった（学習者の System.exit など）。終了コードは code に入れる
  // （例外の型の欄には入れない。コードレビュー 1a L-10）
  return { kind: 'exited-early', code: raw.end.code, partialOutput };
}

export type FileOrigins = Record<string, Diagnostic['origin']>;

export type MapOptions = {
  /** teavm-javac の列はタブを8桁として数える（JDK は文字の位置）。true なら文字の位置に戻す */
  tabsExpanded?: boolean;
};

/** タブを8桁として数えた列（1始まり）を、その行の文字の位置（1始まり）に戻す */
export function expandedToCharColumn(line: string, column: number): number {
  let col = 1;
  for (let i = 0; i < line.length; i++) {
    if (col >= column) return i + 1;
    col = line[i] === '\t' ? Math.floor((col - 1) / 8) * 8 + 9 : col + 1;
  }
  return line.length + 1;
}

/**
 * コンパイルエラーの位置を直す。学習者のファイルでは外枠の分を戻し、
 * 外枠の最後の } の行（学習者のファイルの最後の行より後ろ）は最後の行の末尾にする
 */
export function mapDiagnostics(
  raw: RawDiagnostic[],
  assembled: Pick<Assembled, 'wrapped' | 'files'>,
  origins: FileOrigins,
  options: MapOptions = {},
): Diagnostic[] {
  return raw.map((d) => {
    let column = d.column;
    if (options.tabsExpanded && d.line > 0 && column > 0) {
      const file = assembled.files.find((f) => f.path === d.file);
      const text = file?.content.split('\n')[d.line - 1];
      if (text !== undefined) column = expandedToCharColumn(text, column);
    }
    const wrapped = assembled.wrapped[d.file];
    let line = d.line;
    if (wrapped && d.line > 0) {
      const lines = wrapped.original.split('\n');
      if (d.line > lines.length) {
        line = lines.length;
        column = column > 0 ? lines[lines.length - 1].length + 1 : 0;
      } else {
        const pos = toLearnerPosition(wrapped, d.line, Math.max(1, column));
        line = pos.line;
        column = column > 0 ? pos.column : 0;
      }
    }
    return {
      file: d.file,
      line,
      column,
      severity: d.severity,
      message: d.message,
      origin: origins[d.file] ?? 'harness',
    };
  });
}
