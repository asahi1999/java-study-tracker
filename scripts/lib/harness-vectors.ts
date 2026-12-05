// ハーネスの共通テストデータ（java/test-vectors/）を、JDK と teavm-javac の両方で動かして確かめる
// （設計書 6-9 の「Scanner」「ハーネス」の行。content-verify が、問題とは別の項目として動かす）。
// 1つのテストデータを1つの Java のプログラムにまとめ、エンジンごとに1回だけコンパイル・実行する（CI の時間を短くするため）
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { generateJqCases } from '../../src/domain/java/harness.ts';
import { toJavaStringLiteral } from '../../src/domain/java/javaString.ts';
import { buildJqCheckFile, readLocalOutput } from '../../src/domain/java/jqCheckFile.ts';
import type { SourceFile, SourceKind } from '../../src/domain/java/types.ts';
import type { RunJob } from '../../src/runtime/java/JavaRunner.ts';
import { loadHarness } from './harness-files.ts';
import { compileWithJdk, runJqCheckSource, runWithJdk } from './jdk.ts';
import { JAVA_DIR } from './paths.ts';
import { runTeavmIsolated } from './teavm-run.ts';
import { checkAllPass, type Engine, ENGINE_LABEL, runOnEngine } from './verify.ts';

export type VectorReport = { id: string; ok: boolean; problems: string[] };

const RUN_MS = 20_000;

/** 1つのプログラムを動かして標準出力を返す（コンパイルエラー・実行の失敗は例外） */
export async function runProgram(
  engine: Engine,
  files: SourceFile[],
  mainClass: string,
): Promise<string> {
  if (engine === 'jdk') {
    const compiled = await compileWithJdk(files);
    if (!compiled.ok) throw new Error(`JDK でコンパイルできない: ${compiled.output.slice(0, 300)}`);
    try {
      const raw = await runWithJdk(compiled.dir, RUN_MS, mainClass);
      if (raw.end.kind !== 'exit' || raw.end.code !== 0)
        throw new Error(`JDK で最後まで動かない: ${raw.stderr.slice(0, 300)}`);
      return raw.stdout;
    } finally {
      await compiled.cleanup();
    }
  }
  const r = await runTeavmIsolated({ files, timeoutMs: RUN_MS, mainClass });
  if (r.kind === 'compile-error')
    throw new Error(
      `teavm でコンパイルできない: ${r.diagnostics
        .map((d) => `${d.file}:${d.line} ${d.message}`)
        .join(' / ')
        .slice(0, 300)}`,
    );
  if (r.kind === 'internal-error')
    throw new Error(`teavm の実行環境のエラー: ${r.message.slice(0, 300)}`);
  if (r.run.end.kind !== 'exit' || r.run.end.code !== 0)
    throw new Error(`teavm で最後まで動かない（${r.run.end.kind}）: ${r.run.stderr.slice(0, 300)}`);
  return r.run.stdout;
}

/** ハーネスのファイルのうち、名前を指定したものだけ（StdinBridge はエンジンごとの版） */
function harnessFiles(engine: Engine, names: string[]): SourceFile[] {
  return loadHarness(engine === 'jdk' ? 'jdk' : 'browser').files.filter((f) =>
    names.includes(f.path),
  );
}

/** 両方のエンジンの出力を行ごとに比べる。違えば、その行の番号（= テストデータの番号）と名前で報告する */
export function compareLines(names: string[], jdk: string, teavm: string): string[] {
  const a = jdk.split('\n');
  const b = teavm.split('\n');
  const problems: string[] = [];
  for (let i = 0; i < names.length; i++) {
    if (a[i] !== b[i]) {
      problems.push(
        `「${names[i]}」が JDK と teavm で違う（JDK: ${a[i] ?? 'なし'}、teavm: ${b[i] ?? 'なし'}）`,
      );
    }
  }
  return problems;
}

// ---------------------------------------------------------------------------
// Scanner（scanner.json。設計書 4-6）

export type ScannerVector = { name: string; input: string; calls: string[] };

const VALUE_CALLS = new Set([
  'next',
  'nextInt',
  'nextLong',
  'nextDouble',
  'nextBoolean',
  'nextLine',
  'hasNext',
  'hasNextInt',
  'hasNextLine',
]);

/** 呼び出しの並びを Java にする。1つのテストデータの結果を1行に出す */
export function scannerProgram(vectors: ScannerVector[]): string {
  const body: string[] = [];
  vectors.forEach((v, i) => {
    body.push(`        StdinBridge.set(${toJavaStringLiteral(v.input)});`);
    body.push('        sc = new java.util.Scanner(System.in);');
    body.push(`        out = new StringBuilder("${i}:");`);
    for (const call of v.calls) {
      if (call === 'new') {
        body.push('        sc = new java.util.Scanner(System.in);', '        out.append(" new");');
      } else if (call === 'close') {
        body.push('        sc.close();', '        out.append(" close");');
      } else if (VALUE_CALLS.has(call)) {
        body.push(
          `        try { String v = show(sc.${call}()); out.append(" ${call}=").append(v); }`,
          `        catch (RuntimeException e) { out.append(" ${call}!").append(e.getClass().getName()); }`,
        );
      } else {
        throw new Error(`scanner.json「${v.name}」: 知らない呼び出し ${call}`);
      }
    }
    body.push('        System.out.println(out);');
  });
  return [
    '// content-verify が java/test-vectors/scanner.json から作る',
    'final class JqScannerVectors {',
    '    static String show(Object v) {',
    '        if (!(v instanceof String)) return String.valueOf(v);',
    '        String s = (String) v;',
    '        StringBuilder sb = new StringBuilder("[");',
    '        for (int i = 0; i < s.length(); i++) {',
    '            char c = s.charAt(i);',
    '            if (c < 0x20 || c > 0x7e) sb.append("\\\\u").append(Integer.toHexString(c | 0x10000).substring(1));',
    '            else sb.append(c);',
    '        }',
    '        return sb.append("]").toString();',
    '    }',
    '',
    '    public static void main(String[] args) {',
    '        java.util.Scanner sc;',
    '        StringBuilder out;',
    ...body,
    '        System.exit(0); // teavm は System.exit で終わりを知らせる（main が戻っただけでは終わらない）',
    '    }',
    '}',
    '',
  ].join('\n');
}

export function loadVectors<T>(name: string, javaDir = JAVA_DIR): T {
  return JSON.parse(readFileSync(path.join(javaDir, 'test-vectors', name), 'utf8')) as T;
}

export async function verifyScannerVectors(engines: Engine[]): Promise<VectorReport> {
  const id = 'test-vectors scanner.json';
  try {
    const { cases } = loadVectors<{ cases: ScannerVector[] }>('scanner.json');
    const program = scannerProgram(cases);
    const outputs = new Map<Engine, string>();
    for (const engine of engines) {
      const files = [
        { path: 'JqScannerVectors.java', content: program },
        ...harnessFiles(engine, ['StdinBridge.java']),
      ];
      outputs.set(engine, await runProgram(engine, files, 'JqScannerVectors'));
    }
    const jdk = outputs.get('jdk') ?? '';
    const problems: string[] = [];
    if (jdk.split('\n').filter(Boolean).length !== cases.length)
      problems.push(`JDK の出力の行の数が ${cases.length} と違う`);
    const teavm = outputs.get('teavm');
    if (teavm !== undefined)
      problems.push(
        ...compareLines(
          cases.map((c) => c.name),
          jdk,
          teavm,
        ),
      );
    return { id, ok: problems.length === 0, problems };
  } catch (e) {
    return { id, ok: false, problems: [(e as Error).message] };
  }
}

// ---------------------------------------------------------------------------
// 出力の正規化と JSON のエスケープ（normalize.json・json-escape.json。設計書 5-3・5-4、コードレビュー 1a M-3）

export type NormalizeVector = { name: string; input: string; output: string };
export type EscapeVector = { name: string; value: string };

/**
 * Java の文字列リテラル。サロゲート（片方だけのものを含む）は \uXXXX で書く
 * （UTF-8 のファイルに片方だけのサロゲートは書けないため。\u000a などの改行・引用符は toJavaStringLiteral の8進で書く）
 */
export function javaLiteralWithSurrogates(s: string): string {
  let out = '';
  let plain = '';
  const flush = () => {
    if (plain !== '') out += (out === '' ? '' : ' + ') + toJavaStringLiteral(plain);
    plain = '';
  };
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdfff) {
      flush();
      out += `${out === '' ? '' : ' + '}"\\u${c.toString(16).padStart(4, '0')}"`;
    } else {
      plain += s[i];
    }
  }
  flush();
  return out === '' ? '""' : out;
}

/** 1行に1つずつ、正規化した文字列と、エスケープした文字列を JSON（JqProtocol.quote）で出す */
export function textProgram(normalize: NormalizeVector[], escape: EscapeVector[]): string {
  return [
    '// content-verify が java/test-vectors/normalize.json・json-escape.json から作る',
    'final class JqTextVectors {',
    '    public static void main(String[] args) {',
    ...normalize.map(
      (v) =>
        `        System.out.println(JqProtocol.quote(JqText.normalize(${javaLiteralWithSurrogates(v.input)})));`,
    ),
    ...escape.map(
      (v) => `        System.out.println(JqProtocol.quote(${javaLiteralWithSurrogates(v.value)}));`,
    ),
    '        System.exit(0);',
    '    }',
    '}',
    '',
  ].join('\n');
}

/** 出力の各行を JSON として読み、期待する文字列と比べる */
export function checkTextOutput(
  engine: string,
  stdout: string,
  expected: { name: string; value: string }[],
): string[] {
  const lines = stdout.split('\n');
  const problems: string[] = [];
  expected.forEach((e, i) => {
    const line = lines[i] ?? '';

    if (!/^[\x20-\x7e]*$/.test(line))
      problems.push(`${engine}: 「${e.name}」の JSON が ASCII だけでない`);
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      problems.push(`${engine}: 「${e.name}」の JSON が読めない（${line.slice(0, 60)}）`);
      return;
    }
    if (value !== e.value)
      problems.push(
        `${engine}: 「${e.name}」が ${JSON.stringify(e.value)} にならない（${JSON.stringify(value)}）`,
      );
  });
  return problems;
}

export async function verifyTextVectors(engines: Engine[]): Promise<VectorReport> {
  const id = 'test-vectors normalize.json・json-escape.json';
  try {
    const normalize = loadVectors<{ cases: NormalizeVector[] }>('normalize.json').cases;
    const escape = loadVectors<{ strings: EscapeVector[] }>('json-escape.json').strings;
    const expected = [
      ...normalize.map((v) => ({ name: `正規化: ${v.name}`, value: v.output })),
      ...escape.map((v) => ({ name: `エスケープ: ${v.name}`, value: v.value })),
    ];
    const cases = generateJqCases({
      step: 'test-vectors',
      rev: 1,
      source: 'compact',
      stdin: '',
      learnerFileNames: [],
      stages: [],
    });
    const problems: string[] = [];
    for (const engine of engines) {
      const files = [
        { path: 'JqTextVectors.java', content: textProgram(normalize, escape) },
        { path: 'JqCases.java', content: cases },
        ...harnessFiles(engine, ['JqProtocol.java', 'JqText.java', 'JqCapture.java']),
      ];
      const out = await runProgram(engine, files, 'JqTextVectors');
      problems.push(...checkTextOutput(engine === 'jdk' ? 'JDK' : 'teavm', out, expected));
    }
    return { id, ok: problems.length === 0, problems };
  } catch (e) {
    return { id, ok: false, problems: [(e as Error).message] };
  }
}

// ---------------------------------------------------------------------------
// double の表示（double.json。設計書 6-9、02-requirements.md 8-3）

/** known があるものは、違うと分かっている（比べない） */
export type DoubleVector = { expr: string; known?: string };

export function doubleProgram(values: DoubleVector[]): string {
  return [
    '// content-verify が java/test-vectors/double.json から作る',
    'final class JqDoubleVectors {',
    '    public static void main(String[] args) {',
    ...values.map((v) => `        System.out.println(${v.expr});`),
    '        System.exit(0);',
    '    }',
    '}',
    '',
  ].join('\n');
}

export async function verifyDoubleVectors(engines: Engine[]): Promise<VectorReport> {
  const id = 'test-vectors double.json';
  try {
    const { values } = loadVectors<{ values: DoubleVector[] }>('double.json');
    const files = [{ path: 'JqDoubleVectors.java', content: doubleProgram(values) }];
    const outputs = new Map<Engine, string>();
    for (const engine of engines)
      outputs.set(engine, await runProgram(engine, files, 'JqDoubleVectors'));
    const teavm = outputs.get('teavm');
    // known のある行（違うと分かっているもの）は除いて比べる
    const keep = (text: string) =>
      text
        .split('\n')
        .filter((_, i) => !values[i]?.known)
        .join('\n');
    const problems =
      teavm === undefined
        ? []
        : compareLines(
            values.filter((v) => !v.known).map((v) => v.expr),
            keep(outputs.get('jdk') ?? ''),
            keep(teavm),
          );
    return { id, ok: problems.length === 0, problems };
  } catch (e) {
    return { id, ok: false, problems: [(e as Error).message] };
  }
}

// ---------------------------------------------------------------------------
// 実行の単位ごとの状態（state.json。設計書 5-3、コードレビュー 2〜4a H-1）

export type StateVector = {
  name: string;
  source: SourceKind;
  code: string;
  stdin: string;
  cases: { name: string; stdin: string; expected: string }[];
  tests?: string;
};

export function stateJob(v: StateVector): RunJob {
  return {
    stepId: 'test-vectors.state',
    rev: 1,
    source: v.source,
    learnerFiles: [{ path: 'Main.java', content: v.code }],
    givenFiles: [],
    testsJava: v.tests ?? null,
    stdin: v.stdin,
    stages: [{ n: 1, cases: v.cases }],
    timeoutMs: 3000,
  };
}

/** static を使う正しいコードが、JDK・teavm・手元の JqCheck.java（JDK）の全部で、全部の松明をともすか */
export async function verifyStateVectors(engines: Engine[]): Promise<VectorReport> {
  const id = 'test-vectors state.json';
  try {
    const { cases } = loadVectors<{ cases: StateVector[] }>('state.json');
    const problems: string[] = [];
    for (const v of cases) {
      const job = stateJob(v);
      for (const engine of engines) {
        const why = checkAllPass(await runOnEngine(engine, job));
        if (why) problems.push(`「${v.name}」（${ENGINE_LABEL[engine]}）: ${why}`);
      }
      const file = buildJqCheckFile(job, loadHarness('jdk'));
      const local = await runJqCheckSource(file.source);
      const reading = readLocalOutput(local.text, file, job.stepId, job.rev);
      const result = reading.kind === 'result' ? reading.result : null;
      const why = result ? checkAllPass(result) : `読めない（${reading.kind}）`;
      if (why) problems.push(`「${v.name}」（JqCheck.java）: ${why}`);
    }
    return { id, ok: problems.length === 0, problems };
  } catch (e) {
    return { id, ok: false, problems: [(e as Error).message] };
  }
}
