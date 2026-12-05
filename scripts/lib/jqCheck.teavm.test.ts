// 手元で実行する JqCheck.java（設計書 5-6）を、本物の JDK の「ソースファイルのまま実行」で動かし、
// 貼られた出力の読み取り（readLocalOutput）までを通して確かめる（npm run test:teavm。JDK が必要）
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { buildJqCheckFile, readLocalOutput } from '../../src/domain/java/jqCheckFile.ts';
import type { RunJob } from '../../src/runtime/java/JavaRunner.ts';
import { loadHarness } from './harness-files.ts';

const dirs: string[] = [];
afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

/** JqCheck.java を作って java JqCheck.java で動かし、ターミナルに出る文字（標準出力と標準エラー）を返す */
function runLocally(job: RunJob, lang: 'en' | 'ja' = 'en') {
  const file = buildJqCheckFile(job, loadHarness('jdk'));
  const dir = mkdtempSync(path.join(os.tmpdir(), 'jq-check-'));
  dirs.push(dir);
  writeFileSync(path.join(dir, 'JqCheck.java'), file.source, 'utf8');
  const flags =
    lang === 'en'
      ? ['-Duser.language=en', '-Duser.country=US']
      : ['-Duser.language=ja', '-Duser.country=JP'];
  const r = spawnSync(
    'java',
    [...flags, '-Dstdout.encoding=UTF-8', '-Dstderr.encoding=UTF-8', 'JqCheck.java'],
    {
      cwd: dir,
      encoding: 'utf8',
      timeout: 60_000,
    },
  );
  return { file, text: `${r.stdout}${r.stderr}`, code: r.status };
}

const compactJob = (code: string, overrides: Partial<RunJob> = {}): RunJob => ({
  stepId: 'ch01.local-check',
  rev: 3,
  source: 'compact',
  learnerFiles: [{ path: 'Main.java', content: code }],
  givenFiles: [],
  testsJava: null,
  stdin: '勇者\n3\n',
  stages: [
    {
      n: 1,
      cases: [
        { name: '勇者', stdin: '勇者\n3\n', expected: '勇者: 6\n' },
        { name: '魔王', stdin: '魔王\n10\n', expected: '魔王: 20\n' },
      ],
    },
  ],
  timeoutMs: 3000,
  ...overrides,
});

const GOOD = [
  'import java.util.Scanner;',
  '',
  'void main() {',
  '    Scanner sc = new Scanner(System.in);',
  '    String name = sc.nextLine();',
  '    int n = sc.nextInt();',
  '    System.out.println(name + ": " + n * 2);',
  '}',
  '',
].join('\n');

describe('JqCheck.java を JDK で動かす（設計書 5-6）', () => {
  it('compact: 全部通る出力を読むと合格。入力（Scanner）は JDK 版の StdinBridge で渡る', () => {
    const { file, text, code } = runLocally(compactJob(GOOD));
    expect(code).toBe(0);
    const r = readLocalOutput(text, file, 'ch01.local-check', 3);
    expect(r).toMatchObject({ kind: 'result', check: 'same', rev: 3 });
    if (r.kind !== 'result' || r.result.kind !== 'judged') throw new Error(text);
    expect(r.result).toMatchObject({ passed: 2, total: 2, displayOutput: '勇者: 6\n' });
  });

  it('例外: 例外の行を、自分のコードの行（JqCheck.java の行 − 2）にする', () => {
    const bad = GOOD.replace('n * 2', 'n / (n - n)');
    const { file, text } = runLocally(compactJob(bad));
    const r = readLocalOutput(text, file, 'ch01.local-check', 3);
    if (r.kind !== 'result' || r.result.kind !== 'judged') throw new Error(text);
    expect(r.result.passed).toBe(0);
    expect(r.result.stages[0].cases[0].error).toEqual({
      type: 'java.lang.ArithmeticException',
      line: 7,
      file: 'Main.java',
      message: null,
    });
  });

  it('コンパイルエラー（日本語の JDK）: 行と列を自分のコードの位置に直す', () => {
    const bad = GOOD.replace('int n = sc.nextInt();', 'int n = sc.nextInt()');
    const { file, text, code } = runLocally(compactJob(bad), 'ja');
    expect(code).not.toBe(0);
    const r = readLocalOutput(text, file, 'ch01.local-check', 3);
    if (r.kind !== 'compile-error') throw new Error(text);
    expect(r.result.diagnostics[0]).toMatchObject({
      origin: 'learner',
      line: 6,
      column: 25,
      message: "';'がありません",
    });
  });

  it('compact の1行目のエラーは、足した「final class Main { 」の分の列を引く', () => {
    const { file, text } = runLocally(compactJob('void main() { int x = "a"; }\n'));
    const r = readLocalOutput(text, file, 'ch01.local-check', 3);
    if (r.kind !== 'compile-error') throw new Error(text);
    expect(r.result.diagnostics[0]).toMatchObject({ origin: 'learner', line: 1, column: 23 });
  });

  it('class: public class Main・public な配るファイル・テスト関数（JqProblemTests）が1ファイルで動く', () => {
    const job: RunJob = {
      stepId: 'ch04.local-class',
      rev: 1,
      source: 'class',
      learnerFiles: [
        {
          path: 'Main.java',
          content: [
            'import java.util.List;',
            '',
            'public class Main {',
            '    static int sum(List<Pos> ps) {',
            '        int s = 0;',
            '        for (Pos p : ps) s += p.x();',
            '        return s;',
            '    }',
            '',
            '    public static void main(String[] args) {',
            '        System.out.println(sum(List.of(new Pos(1), new Pos(2))));',
            '    }',
            '}',
            '',
          ].join('\n'),
        },
      ],
      givenFiles: [
        { path: 'Pos.java', content: 'import java.util.Objects;\n\npublic record Pos(int x) {}\n' },
      ],
      testsJava: [
        'import java.util.List;',
        '',
        'final class JqProblemTests extends JqTests {',
        '    @Override',
        '    void run(int stage) {',
        '        check("sum: 1 + 2", () -> Main.sum(List.of(new Pos(1), new Pos(2))), 3);',
        '        check("sum: 空", () -> Main.sum(List.of()), 0);',
        '    }',
        '}',
        '',
      ].join('\n'),
      stdin: '',
      stages: [{ n: 1, cases: [{ name: 'そのまま', stdin: '', expected: '3\n' }] }],
      timeoutMs: 3000,
    };
    const { file, text, code } = runLocally(job);
    expect(code).toBe(0);
    const r = readLocalOutput(text, file, 'ch04.local-class', 1);
    if (r.kind !== 'result' || r.result.kind !== 'judged') throw new Error(text);
    expect(r.result).toMatchObject({ passed: 3, total: 3 });
  });

  it('static なフィールド・static な Scanner も、ケースごとに新しく作る（コードレビュー 2〜4a H-1）', () => {
    const code = [
      'static Scanner sc = new Scanner(System.in);',
      'static int calls = 0;',
      '',
      'void main() {',
      '    calls++;',
      '    String name = sc.nextLine();',
      '    int n = sc.nextInt();',
      '    System.out.println(name + ": " + n * 2 * calls);',
      '}',
      '',
    ].join('\n');
    const { file, text } = runLocally(compactJob(code));
    const r = readLocalOutput(text, file, 'ch01.local-check', 3);
    if (r.kind !== 'result' || r.result.kind !== 'judged') throw new Error(text);
    expect(r.result).toMatchObject({ passed: 2, total: 2, displayOutput: '勇者: 6\n' });
  });
});
