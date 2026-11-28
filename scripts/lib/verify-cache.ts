// content-verify の結果のキャッシュ（設計書 6-9）。通った結果だけを .cache/content-verify/ に置き、
// 次の実行で同じキーなら動かさずに OK とする。キーは、問題のフォルダの全ファイルと、検証の仕組み
// （ハーネス・代わりの Scanner・共通テストデータ・teavm-javac と jq-shim の版・JDK の版・検証のスクリプト）の SHA-256
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { ROOT } from './paths.ts';

export const CACHE_DIR = path.join(ROOT, '.cache', 'content-verify');

/** 検証の結果を変えうるもの（教材のフォルダの外）。フォルダは中の全ファイル */
const SYSTEM_PATHS = [
  'scripts/content-verify.ts',
  'scripts/content-build.ts',
  'scripts/lib',
  'src/domain/java',
  'src/runtime/java/core',
  'src/runtime/java/JavaRunner.ts',
  'src/runtime/java/assets.ts',
  'src/content/schema.ts',
  'src/content/runJob.ts',
  'java',
  'public/java/teavm-javac',
  'public/java/jq-shim',
];

function listFiles(full: string): string[] {
  if (!existsSync(full)) return [];
  if (!statSync(full).isDirectory()) return [full];
  return readdirSync(full)
    .sort()
    .flatMap((name) => listFiles(path.join(full, name)));
}

function hashFiles(h: ReturnType<typeof createHash>, base: string, files: string[]) {
  for (const f of files) {
    h.update(path.relative(base, f).split(path.sep).join('/'));
    h.update('\0');
    h.update(readFileSync(f));
    h.update('\0');
  }
}

let jdkVersion: string | null = null;
/** java -version の出力（標準エラーに出る） */
function javaVersion(): string {
  jdkVersion ??= (() => {
    const r = spawnSync('java', ['-version'], { encoding: 'utf8' });
    return `${r.stdout ?? ''}${r.stderr ?? ''}` || 'unknown';
  })();
  return jdkVersion;
}

/** 検証の仕組みのハッシュ。contentRootFiles は教材の共通のファイル（course.yaml・errors.yaml など） */
export function systemKey(engines: string[], contentRootFiles: string[]): string {
  const h = createHash('sha256');
  h.update(`engines:${engines.join(',')}\0jdk:${javaVersion()}\0`);
  hashFiles(
    h,
    ROOT,
    SYSTEM_PATHS.flatMap((p) => listFiles(path.join(ROOT, p))).filter(
      (f) => !/\.test\.ts$/.test(f),
    ),
  );
  hashFiles(
    h,
    ROOT,
    contentRootFiles.filter((f) => existsSync(f)),
  );
  return h.digest('hex');
}

/** 1つの項目のキー（system のキー ＋ その項目のファイル） */
export function itemKey(system: string, base: string, files: string[]): string {
  const h = createHash('sha256');
  h.update(system);
  hashFiles(
    h,
    base,
    files.flatMap((f) => listFiles(f)),
  );
  return h.digest('hex');
}

const fileOf = (id: string) => path.join(CACHE_DIR, `${id.replace(/[^\w.-]+/g, '_')}.json`);

export function isCached(id: string, key: string): boolean {
  try {
    return (JSON.parse(readFileSync(fileOf(id), 'utf8')) as { key?: string }).key === key;
  } catch {
    return false;
  }
}

export function saveCache(id: string, key: string): void {
  mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(fileOf(id), `${JSON.stringify({ key })}\n`, 'utf8');
}
