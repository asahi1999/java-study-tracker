// ハーネスの共通テストデータ（java/test-vectors/）を、JDK と teavm-javac の両方で動かして確かめる
// （設計書 6-9 の「Scanner」「ハーネス」の行。content-verify が、問題とは別の項目として動かす）。
// 1つのテストデータを1つの Java のプログラムにまとめ、エンジンごとに1回だけコンパイル・実行する（CI の時間を短くするため）
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { toJavaStringLiteral } from '../../src/domain/java/javaString.ts';
import type { SourceFile } from '../../src/domain/java/types.ts';
import { loadHarness } from './harness-files.ts';
import { compileWithJdk, runWithJdk } from './jdk.ts';
import { JAVA_DIR } from './paths.ts';
import { runTeavmIsolated } from './teavm-run.ts';
import type { Engine } from './verify.ts';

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
