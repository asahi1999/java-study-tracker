import { describe, expect, it } from 'vitest';

import type { RunJob } from '../../runtime/java/JavaRunner.ts';
import type { HarnessSources } from './harness.ts';
import {
  blankTopLevelPublic,
  buildJqCheckFile,
  extractImports,
  JQ_CHECK_COMPACT_OPEN,
  JQ_CHECK_ENTRY,
  locateInJqCheck,
  parseJavacText,
  readLocalOutput,
} from './jqCheckFile.ts';

const harness: HarnessSources = {
  files: [
    {
      path: 'JqRun.java',
      content:
        'import java.util.Objects;\n\nfinal class JqRun {\n    public static void main(String[] args) {}\n}\n',
    },
    { path: 'StdinBridge.java', content: 'final class StdinBridge {}\n' },
  ],
};

function job(overrides: Partial<RunJob> = {}): RunJob {
  return {
    stepId: 'ch00.sample',
    rev: 2,
    source: 'compact',
    learnerFiles: [
      {
        path: 'Main.java',
        content: 'import java.util.List;\nvoid main() {\n    System.out.println(List.of(1));\n}\n',
      },
    ],
    givenFiles: [],
    testsJava: null,
    stdin: '',
    stages: [{ n: 1, cases: [{ name: '一覧', stdin: '', expected: '[1]\n' }] }],
    timeoutMs: 3000,
    ...overrides,
  };
}

const RS = '\u001e';

describe('extractImports・blankTopLevelPublic', () => {
  it('import 文を取り出し、同じ長さの空白にする（コメントと文字列の中は見ない）', () => {
    const src =
      'import java.util.*; // import x;\nString s = "import y;";\nimport static java.lang.Math.max;\n';
    const r = extractImports(src);
    expect(r.imports).toEqual(['import java.util.*;', 'import static java.lang.Math.max;']);
    expect(r.positions).toEqual([
      { line: 1, column: 1 },
      { line: 3, column: 1 },
    ]);
    expect(r.rest.length).toBe(src.length);
    expect(r.rest.split('\n')[0]).toBe(`${' '.repeat(19)} // import x;`);
    expect(r.rest).toContain('"import y;"');
  });

  it('一番外の public だけを空白にする', () => {
    const src = 'public record Pos(int x) {\n    public int twice() { return x * 2; }\n}\n';
    const out = blankTopLevelPublic(src);
    expect(out.startsWith('       record Pos')).toBe(true);
    expect(out).toContain('    public int twice()');
  });
});

describe('buildJqCheckFile（設計書 5-6）', () => {
  it('compact: 1行目に import、2行目に入口、3行目から学習者のコード（行は +2）', () => {
    const f = buildJqCheckFile(job(), harness);
    const lines = f.source.split('\n');
    expect(lines[0]).toBe('import module java.base; import java.util.List;');
    expect(lines[1]).toBe(JQ_CHECK_ENTRY);
    expect(lines[2]).toBe(`${JQ_CHECK_COMPACT_OPEN}${' '.repeat(22)}`);
    expect(lines[3]).toBe('void main() {');
    expect(lines[4]).toBe('    System.out.println(List.of(1));');
    expect(lines[6]).toBe('}'); // 包んだクラスの閉じ
    expect(f.learnerLines).toBe(4);
    expect(f.learnerFirstLineShift).toBe(JQ_CHECK_COMPACT_OPEN.length);
    // ハーネスの import は書かない（1行目の import module java.base; で足りる）
    expect(f.source).not.toContain('import java.util.Objects;');
    expect(f.source).toContain('final class JqRun {');
    // スタックトレースのファイル名は JqCheck.java
    expect(f.source).toMatch(/static final String\[\] FILES = \{\s*"JqCheck\.java",\s*\}/);
    expect(f.source).toContain('static final String STEP = "ch00.sample";');
    expect(f.source).toContain('new Main().main();');
  });

  it('class: 包まない。配るファイルとテストの import を1行目に集め、public を空白にする', () => {
    const f = buildJqCheckFile(
      job({
        source: 'class',
        learnerFiles: [
          {
            path: 'Main.java',
            content: 'public class Main {\n    public static void main(String[] args) {}\n}\n',
          },
        ],
        givenFiles: [
          { path: 'Pos.java', content: 'import java.util.Objects;\npublic record Pos(int x) {}\n' },
        ],
        testsJava: 'final class JqProblemTests extends JqTests {\n    void run(int stage) {}\n}\n',
      }),
      harness,
    );
    const lines = f.source.split('\n');
    expect(lines[0]).toBe('import module java.base; import java.util.Objects;');
    expect(lines[2]).toBe('public class Main {'); // 学習者のコードはそのまま
    expect(f.source).toContain('       record Pos(int x) {}');
    expect(f.source).toContain('Main.main(new String[0]);');
    expect(f.source).toContain('return JqTests.runStage(new JqProblemTests(), stage);');
    expect(f.segments.map((s) => [s.origin, s.file])).toEqual([
      ['learner', 'Main.java'],
      ['given', 'Pos.java'],
      ['tests', 'JqProblemTests.java'],
      ['harness', 'JqRun.java'],
      ['harness', 'StdinBridge.java'],
      ['harness', 'JqCases.java'],
      ['harness', 'JqEntry.java'],
    ]);
  });

  it('学習者が import module java.base; を書いていても二重にしない', () => {
    const f = buildJqCheckFile(
      job({
        learnerFiles: [
          { path: 'Main.java', content: 'import module java.base;\nvoid main() {}\n' },
        ],
      }),
      harness,
    );
    expect(f.source.split('\n')[0]).toBe('import module java.base;');
  });
});

describe('locateInJqCheck（行の直し +2）', () => {
  const f = buildJqCheckFile(
    job({ givenFiles: [{ path: 'Pos.java', content: 'record Pos(int x) {}\n' }] }),
    harness,
  );

  it('学習者のコードの行は 2 を引く。compact の1行目は足した分の列も引く', () => {
    expect(locateInJqCheck(f, 3, 25)).toEqual({
      origin: 'learner',
      file: 'Main.java',
      line: 1,
      column: 25 - JQ_CHECK_COMPACT_OPEN.length,
    });
    expect(locateInJqCheck(f, 5, 10)).toEqual({
      origin: 'learner',
      file: 'Main.java',
      line: 3,
      column: 10,
    });
  });

  it('包んだクラスの閉じの行は、学習者の最後の行にする', () => {
    expect(locateInJqCheck(f, 7)).toMatchObject({ origin: 'learner', line: 4 });
  });

  it('配るファイルは、そのファイルの中の行にする', () => {
    expect(locateInJqCheck(f, 8)).toMatchObject({ origin: 'given', file: 'Pos.java', line: 1 });
    expect(locateInJqCheck(f, 1)).toMatchObject({ origin: 'harness', file: 'JqCheck.java' });
  });
});

describe('parseJavacText', () => {
  it('英語の JDK。前のフォルダの名前（Windows の \\ も）を外す', () => {
    const text = [
      "C:\\Users\\me\\JqCheck.java:5: error: ';' expected",
      '    int x = 1',
      '             ^',
      '/home/me/JqCheck.java:6: error: cannot find symbol',
      '    Lst.of(1);',
      '    ^',
      '  symbol:   variable Lst',
      '  location: class Main',
      '2 errors',
      'error: compilation failed',
    ].join('\r\n');
    expect(parseJavacText(text)).toEqual([
      { file: 'JqCheck.java', line: 5, column: 14, severity: 'error', message: "';' expected" },
      {
        file: 'JqCheck.java',
        line: 6,
        column: 5,
        severity: 'error',
        message: 'cannot find symbol\n  symbol:   variable Lst\n  location: class Main',
      },
    ]);
  });

  it('日本語の JDK（JDK 25.0.5 の出力の形）', () => {
    const text = [
      "JqCheck.java:6: エラー: ';'がありません",
      '    int z = 0',
      '             ^',
      'エラー1個',
      'エラー: コンパイルが失敗しました',
    ].join('\n');
    expect(parseJavacText(text)).toEqual([
      { file: 'JqCheck.java', line: 6, column: 14, severity: 'error', message: "';'がありません" },
    ]);
  });
});

describe('readLocalOutput（貼られた出力。設計書 5-4・5-6）', () => {
  const f = buildJqCheckFile(job(), harness);
  const hello = (step = 'ch00.sample', rev = 2) =>
    `${RS}@@jq {"t":"hello","v":2,"step":"${step}","rev":${rev},"source":"compact"}`;
  const done = (passed: number, total: number, step = 'ch00.sample', rev = 2) =>
    `${RS}@@jq {"t":"done","step":"${step}","rev":${rev},"passed":${passed},"total":${total}}`;
  const asIs = `${RS}@@jq {"t":"case","stage":0,"i":0,"name":"そのまま実行","ok":null,"actual":"[1]\\n","error":null}`;

  it('全部通った出力 → 判定の結果（合格）', () => {
    const text = [
      '$ java JqCheck.java',
      '',
      hello(),
      '[1]',
      '',
      asIs,
      '[1]',
      '',
      `${RS}@@jq {"t":"case","stage":1,"i":1,"name":"一覧","ok":true,"actual":"[1]\\n","error":null}`,
      '',
      `${RS}@@jq {"t":"stage","stage":1,"passed":1,"total":1}`,
      '',
      done(1, 1),
    ].join('\n');
    const r = readLocalOutput(text, f, 'ch00.sample', 2);
    expect(r).toMatchObject({ kind: 'result', check: 'same', rev: 2 });
    if (r.kind !== 'result' || r.result.kind !== 'judged') throw new Error();
    expect(r.result).toMatchObject({ passed: 1, total: 1, displayOutput: '[1]\n' });
    expect(r.result.stages[0].cases[0]).toMatchObject({ name: '一覧', ok: true });
  });

  it('U+001E が消えていても読む。例外の行は学習者の行に直す（判定用のコードの行は出さない）', () => {
    const text = [
      hello().slice(1),
      '@@jq {"t":"case","stage":0,"i":0,"name":"そのまま実行","ok":null,"actual":"","error":{"type":"java.lang.ArithmeticException","line":5,"file":"JqCheck.java"}}',
      '@@jq {"t":"case","stage":1,"i":1,"name":"一覧","ok":false,"expected":"[1]\\n","actual":"","error":{"type":"java.lang.ArithmeticException","line":300,"file":"JqCheck.java"}}',
      '@@jq {"t":"stage","stage":1,"passed":0,"total":1}',
      done(0, 1).slice(1),
    ].join('\n');
    const r = readLocalOutput(text, f, 'ch00.sample', 2);
    if (r.kind !== 'result' || r.result.kind !== 'judged') throw new Error(r.kind);
    expect(r.result.asIs?.error).toEqual({
      type: 'java.lang.ArithmeticException',
      line: 3,
      file: 'Main.java',
      message: null,
    });
    expect(r.result.stages[0].cases[0].error).toMatchObject({ line: null, file: null });
  });

  it('rev だけ違う → 記録する（古い版の結果）', () => {
    const r = readLocalOutput(
      [hello('ch00.sample', 1), done(1, 1, 'ch00.sample', 1)].join('\n'),
      f,
      'ch00.sample',
      2,
    );
    expect(r).toMatchObject({ kind: 'result', check: 'old-rev', rev: 1 });
  });

  it('別の問題の出力 → 記録しない', () => {
    const r = readLocalOutput(
      [hello('ch02.other'), done(1, 1, 'ch02.other')].join('\n'),
      f,
      'ch00.sample',
      2,
    );
    expect(r).toEqual({ kind: 'other-step', step: 'ch02.other' });
  });

  it('コンパイルエラー → 行から 2 を引いて自分のコードの行にする（日本語の JDK）', () => {
    const text = [
      'JqCheck.java:5: エラー: シンボルを見つけられません',
      '    System.out.println(Lst.of(1));',
      '                       ^',
      '  シンボル:   変数 Lst',
      '  場所: クラス Main',
      'エラー1個',
      'エラー: コンパイルが失敗しました',
    ].join('\n');
    const r = readLocalOutput(text, f, 'ch00.sample', 2);
    if (r.kind !== 'compile-error') throw new Error(r.kind);
    expect(r.result.diagnostics).toEqual([
      {
        file: 'Main.java',
        line: 3,
        column: 24,
        severity: 'error',
        message: 'シンボルを見つけられません\n  シンボル:   変数 Lst\n  場所: クラス Main',
        origin: 'learner',
      },
    ]);
  });

  it('Windows: CRLF と LF が混ざった出力（判定の行は LF、学習者の println は CRLF）', () => {
    const text = [
      'PS C:\\Users\\learner\\Downloads> java JqCheck.java\r',
      hello() + '\r',
      '[1]\r',
      `${RS}@@jq {"t":"case","stage":0,"i":0,"name":"そのまま実行","ok":null,"actual":"[1]\\r\\n","error":null}`,
      `${RS}@@jq {"t":"case","stage":1,"i":1,"name":"一覧","ok":false,"expected":"[2]\\n","actual":"[1]\\r\\n","error":null}\r`,
      `${RS}@@jq {"t":"stage","stage":1,"passed":0,"total":1}`,
      done(0, 1) + '\r',
    ].join('\n');
    const r = readLocalOutput(text, f, 'ch00.sample', 2);
    if (r.kind !== 'result' || r.result.kind !== 'judged') throw new Error(r.kind);
    expect(r.result).toMatchObject({ passed: 0, total: 1, displayOutput: '[1]\n' });
    expect(r.result.stages[0].cases[0]).toMatchObject({
      ok: false,
      expected: '[2]\n',
      actual: '[1]\n',
    });
  });

  it('Windows: パスの付いたコンパイルエラー（C:\\…\\JqCheck.java）と CRLF', () => {
    const text = [
      'PS C:\\Users\\Java Learner\\Downloads> java C:\\Users\\Java Learner\\Downloads\\JqCheck.java',
      "C:\\Users\\Java Learner\\Downloads\\JqCheck.java:5: エラー: ';'がありません",
      '    System.out.println(List.of(1))',
      '                                  ^',
      'エラー1個',
      'エラー: コンパイルが失敗しました',
    ].join('\r\n');
    const r = readLocalOutput(text, f, 'ch00.sample', 2);
    if (r.kind !== 'compile-error') throw new Error(r.kind);
    expect(r.result.diagnostics).toEqual([
      {
        file: 'Main.java',
        line: 3,
        column: 35,
        severity: 'error',
        message: "';'がありません",
        origin: 'learner',
      },
    ]);
  });

  it('done が無い → 最後まで動いていない', () => {
    expect(readLocalOutput([hello(), asIs].join('\n'), f, 'ch00.sample', 2)).toEqual({
      kind: 'unfinished',
      check: 'same',
    });
  });

  it('出力の上限で止まった → output-limit', () => {
    const r = readLocalOutput(
      [hello(), `${RS}@@jq {"t":"limit","reason":"output"}`].join('\n'),
      f,
      'ch00.sample',
      2,
    );
    expect(r).toMatchObject({ kind: 'result', result: { kind: 'output-limit' } });
  });

  it('判定の行もコンパイルエラーも無い → nothing', () => {
    expect(readLocalOutput('Hello\n', f, 'ch00.sample', 2)).toEqual({ kind: 'nothing' });
    expect(readLocalOutput('', f, 'ch00.sample', 2)).toEqual({ kind: 'nothing' });
  });

  it('2回分を続けて貼ると、最後の1回分だけを読む', () => {
    const passedRun = [
      hello(),
      asIs,
      `${RS}@@jq {"t":"case","stage":1,"i":1,"name":"一覧","ok":true,"actual":"[1]\\n","error":null}`,
      `${RS}@@jq {"t":"stage","stage":1,"passed":1,"total":1}`,
      done(1, 1),
    ];
    const r = readLocalOutput([...passedRun, ...passedRun].join('\n'), f, 'ch00.sample', 2);
    if (r.kind !== 'result' || r.result.kind !== 'judged') throw new Error(r.kind);
    expect(r.result.stages[0].cases).toHaveLength(1);
    // 合格した出力のあとに、途中で止めた出力を貼った → 合格にしない
    expect(readLocalOutput([...passedRun, hello(), asIs].join('\n'), f, 'ch00.sample', 2)).toEqual({
      kind: 'unfinished',
      check: 'same',
    });
    // 合格した出力のあとに、コンパイルエラーの出力 → コンパイルエラー
    const compile = 'JqCheck.java:5: error: cannot find symbol\n    x\n    ^\n';
    expect(readLocalOutput([...passedRun, compile].join('\n'), f, 'ch00.sample', 2).kind).toBe(
      'compile-error',
    );
  });

  it('hello と done の問題が違えば、混ざっている', () => {
    expect(
      readLocalOutput([hello('ch02.other'), done(1, 1)].join('\n'), f, 'ch00.sample', 2),
    ).toEqual({
      kind: 'mixed',
    });
  });

  it('行の頭の空白と、@@jq の前の1文字（化けた U+001E）は許す', () => {
    const text = [`  ▲${hello().slice(1)}`, ` ▲${done(1, 1).slice(1)}`].join('\n');
    expect(readLocalOutput(text, f, 'ch00.sample', 2)).toMatchObject({ kind: 'result' });
  });

  it('学習者の import の書き間違い（1行目に移したもの）は、元の行と列に戻す', () => {
    const file = buildJqCheckFile(
      job({
        learnerFiles: [
          {
            path: 'Main.java',
            content: '// メモ\nimport java.util.Scaner;\nvoid main() {\n}\n',
          },
        ],
      }),
      harness,
    );
    const line1 = file.source.split('\n')[0];
    const col = line1.indexOf('Scaner') + 1;
    const text = `JqCheck.java:1: error: cannot find symbol\n${line1}\n${' '.repeat(col - 1)}^\n`;
    const r = readLocalOutput(text, file, 'ch00.sample', 2);
    if (r.kind !== 'compile-error') throw new Error(r.kind);
    expect(r.result.diagnostics[0]).toMatchObject({
      origin: 'learner',
      file: 'Main.java',
      line: 2,
      column: 'import java.util.'.length + 1,
    });
  });

  it('1行目の import module のエラー・クラスファイルの版の違いは、古い JDK', () => {
    const text = `JqCheck.java:1: error: class, interface, enum, or record expected\nimport module java.base;\n^\n`;
    expect(readLocalOutput(text, f, 'ch00.sample', 2)).toEqual({ kind: 'old-jdk' });
    expect(
      readLocalOutput(
        'error: Could not find or load main class JqCheck.java\n',
        f,
        'ch00.sample',
        2,
      ),
    ).toEqual({ kind: 'old-jdk' });
  });

  it('今のコードと違うコードで作った JqCheck.java の結果なら staleCode', () => {
    const withCode = (code: string) =>
      `${RS}@@jq {"t":"hello","v":2,"step":"ch00.sample","rev":2,"source":"compact","code":"${code}"}`;
    const same = readLocalOutput(
      [withCode(f.codeHash), done(1, 1)].join('\n'),
      f,
      'ch00.sample',
      2,
    );
    expect(same).toMatchObject({ kind: 'result', staleCode: false });
    const other = readLocalOutput(
      [withCode('00000000'), done(1, 1)].join('\n'),
      f,
      'ch00.sample',
      2,
    );
    expect(other).toMatchObject({ kind: 'result', staleCode: true });
  });
});
