import { describe, expect, it } from 'vitest';

import type { ErrorEntry } from '../../content/schema.ts';
import type { Diagnostic, RunResult } from '../../runtime/java/JavaRunner.ts';
import {
  dexHitsOf,
  explainCompileError,
  explainDiagnostic,
  matchCompileDex,
  missingName,
} from './diagnostics.ts';

const errors = [
  {
    id: 'semicolon-expected',
    kind: 'compile',
    match: { javacEn: ["^';' expected$"], javacJa: ["^';'がありません$"] },
  },
  {
    id: 'cannot-find-symbol',
    kind: 'compile',
    match: { javacEn: ['^cannot find symbol'], javacJa: ['^シンボルを見つけられません'] },
  },
  { id: 'arithmetic', kind: 'runtime', match: { exception: ['java.lang.ArithmeticException'] } },
  { id: 'infinite-loop', kind: 'limit', match: {} },
] as unknown as ErrorEntry[];

const diag = (patch: Partial<Diagnostic>): Diagnostic => ({
  file: 'Main.java',
  line: 3,
  column: 5,
  severity: 'error',
  message: "';' expected",
  origin: 'learner',
  ...patch,
});

describe('matchCompileDex', () => {
  it('1行目に英語・日本語の判定を当てる', () => {
    expect(matchCompileDex("';' expected", errors)?.id).toBe('semicolon-expected');
    expect(matchCompileDex("';'がありません", errors)?.id).toBe('semicolon-expected');
    expect(matchCompileDex('cannot find symbol\n  symbol: variable x', errors)?.id).toBe(
      'cannot-find-symbol',
    );
    expect(matchCompileDex('illegal start of expression', errors)).toBeNull();
  });
});

describe('explainDiagnostic（設計書 4-7 の表）', () => {
  it('学習者のファイルは図鑑の項目を付ける', () => {
    expect(explainDiagnostic(diag({}), errors)).toMatchObject({
      kind: 'learner',
      dex: { id: 'semicolon-expected' },
    });
  });

  it('判定用のファイルの cannot find symbol は、見つからない名前を出す', () => {
    const d = diag({
      file: 'JqProblemTests.java',
      origin: 'tests',
      message:
        'cannot find symbol\n  symbol:   method canMove(char[][],int,int)\n  location: variable m of type Main',
    });
    expect(explainDiagnostic(d, errors)).toMatchObject({
      kind: 'missing-symbol',
      name: 'canMove',
      text: expect.stringContaining('`canMove` を見つけられません'),
    });
    expect(missingName('method twice in class Main cannot be applied to given types;')).toBe(
      'twice',
    );
  });

  it('日本語の JDK（手元で実行した JqCheck.java）の文言でも、見つからない名前を出す', () => {
    // JDK 25.0.5 の日本語の出力の形（2026-12-02 に手元で確かめた）
    const d = diag({
      file: 'JqProblemTests.java',
      origin: 'tests',
      message:
        'シンボルを見つけられません\n  シンボル:   メソッド twice(int)\n  場所: タイプMainの変数 m',
    });
    expect(explainDiagnostic(d, errors)).toMatchObject({ kind: 'missing-symbol', name: 'twice' });
    const applied = diag({
      file: 'JqProblemTests.java',
      origin: 'tests',
      message: 'クラス Mainのメソッド thriceは指定された型に適用できません。\n  期待値: int',
    });
    expect(explainDiagnostic(applied, errors)).toMatchObject({
      kind: 'missing-symbol',
      name: 'thrice',
    });
  });

  it('クラスの重複（Jq で始まる名前は予約）', () => {
    expect(explainDiagnostic(diag({ message: 'duplicate class: Pos' }), errors)).toMatchObject({
      kind: 'duplicate-class',
      text: expect.stringContaining('`Pos` という名前は、この問題で配っているファイルと同じ'),
    });
    expect(explainDiagnostic(diag({ message: 'duplicate class: JqRun' }), errors)).toMatchObject({
      text: expect.stringContaining('判定用に予約'),
    });
  });

  it('判定用のファイルのそのほかのエラーは、教材の不具合かもしれない', () => {
    expect(
      explainDiagnostic(diag({ file: 'JqCases.java', origin: 'harness', message: 'x' }), errors),
    ).toMatchObject({ kind: 'harness', text: expect.stringContaining('教材の不具合') });
  });

  it('学習者のファイルを先に、最大5件', () => {
    const list = explainCompileError(
      [
        diag({ origin: 'harness', file: 'JqRun.java' }),
        ...Array.from({ length: 6 }, () => diag({})),
      ],
      errors,
    );
    expect(list).toHaveLength(5);
    expect(list[0].kind).toBe('learner');
  });
});

describe('dexHitsOf（設計書 4-8）', () => {
  it('コンパイルエラーは学習者のファイルの文言、行つき', () => {
    const r: RunResult = { kind: 'compile-error', diagnostics: [diag({}), diag({ line: 9 })] };
    expect(dexHitsOf(r, errors)).toEqual([{ id: 'semicolon-expected', line: 3 }]);
  });

  it('例外は型で、時間切れは固定の ID。図鑑に無いものは入れない', () => {
    const judged: RunResult = {
      kind: 'judged',
      stages: [
        {
          stage: 1,
          passed: 0,
          total: 1,
          cases: [
            {
              stage: 1,
              index: 1,
              name: 'a',
              ok: false,
              expected: 'x',
              actual: '',
              error: {
                type: 'java.lang.ArithmeticException',
                line: 4,
                file: 'Main.java',
                message: null,
              },
            },
          ],
          checks: [],
        },
      ],
      passed: 0,
      total: 1,
      asIs: null,
      displayOutput: '',
      stderr: '',
      ms: 1,
    };
    expect(dexHitsOf(judged, errors)).toEqual([{ id: 'arithmetic', line: 4 }]);
    expect(
      dexHitsOf({ kind: 'timeout', partialOutput: '', doneStages: [], timeoutMs: 3000 }, errors),
    ).toEqual([{ id: 'infinite-loop', line: null }]);
    expect(dexHitsOf({ kind: 'output-limit', partialOutput: '' }, errors)).toEqual([]);
  });
});
