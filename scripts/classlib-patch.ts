// 代わりの Scanner（java/shim）を、teavm-javac の javac 用の標準ライブラリに足す（npm run classlib:patch。設計書 4-6）。
// JDK（java/JDK_VERSION の版）が必要。作るもの（public/java/jq-shim/<版>/）:
//   compile-classlib-teavm.jq.bin … 同梱の compile-classlib-teavm.bin から org/teavm/ を除き、代わりのクラスを足したもの
//                                    （学習者の Java から JSBody などで JavaScript を呼べないように。コードレビュー 1a H-1）
//   shim-classes.bin             … 代わりのクラスだけ（TeaVM に addClassFile で渡す。gzip しない）
//   SHA256SUMS
// --check: 作り直して、展開後のバイト列が同梱のものと一致するか確かめる（npm run classlib:verify。CI の content ジョブ）
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

import { JQ_SHIM_DIR, JQ_SHIM_FILES, TEAVM_DIR, TEAVM_FILES } from '../src/runtime/java/assets.ts';
import {
  type ClassEntry,
  decodeEntries,
  encodeEntries,
} from '../src/runtime/java/core/classlib.ts';
import { JAVA_DIR, PUBLIC_DIR } from './lib/paths.ts';

/** javac が見る標準ライブラリから除く（TeaVM の JavaScript を呼ぶ口など） */
export const DROP_PREFIXES = ['org/teavm/'];

function listJava(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listJava(full));
    else if (name.endsWith('.java')) out.push(full);
  }
  return out;
}

function listClasses(dir: string, base = dir): ClassEntry[] {
  const out: ClassEntry[] = [];
  for (const name of readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listClasses(full, base));
    else if (name.endsWith('.class'))
      out.push({
        name: path.relative(base, full).split(path.sep).join('/'),
        data: readFileSync(full),
      });
  }
  return out;
}

/** java/shim の代わりのクラスを JDK でコンパイルする */
export function compileShim(javaDir = JAVA_DIR): ClassEntry[] {
  const src = path.join(javaDir, 'shim', 'src', 'java.base');
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'jq-shim-'));
  try {
    execFileSync(
      'javac',
      [
        '--patch-module',
        `java.base=${src}`,
        '-encoding',
        'UTF-8',
        '-nowarn',
        '-d',
        tmp,
        ...listJava(src),
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    return listClasses(tmp).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

export type PatchOutput = { classlib: Buffer; shim: Buffer };

/** 展開した中身（gzip の前）を作る */
export function buildPatched(sdkGzip: Buffer, shim: ClassEntry[]): PatchOutput {
  const shimNames = new Set(shim.map((e) => e.name));
  const kept = decodeEntries(gunzipSync(sdkGzip)).filter(
    (e) => !shimNames.has(e.name) && !DROP_PREFIXES.some((p) => e.name.startsWith(p)),
  );
  return {
    classlib: Buffer.from(encodeEntries([...kept, ...shim])),
    shim: Buffer.from(encodeEntries(shim)),
  };
}

const sha256 = (b: Buffer) => createHash('sha256').update(b).digest('hex');

function main() {
  const check = process.argv.includes('--check');
  const sdk = readFileSync(path.join(PUBLIC_DIR, TEAVM_DIR, TEAVM_FILES.compileClasslib));
  const out = buildPatched(sdk, compileShim());
  const dir = path.join(PUBLIC_DIR, JQ_SHIM_DIR);
  const classlibPath = path.join(dir, JQ_SHIM_FILES.compileClasslib);
  const shimPath = path.join(dir, JQ_SHIM_FILES.shimClasses);
  if (check) {
    const problems: string[] = [];
    if (!existsSync(classlibPath) || !existsSync(shimPath)) {
      problems.push(`${JQ_SHIM_DIR} が無い（npm run classlib:patch で作る）`);
    } else {
      if (!gunzipSync(readFileSync(classlibPath)).equals(out.classlib))
        problems.push(`${JQ_SHIM_FILES.compileClasslib} の中身が、作り直したものと違う`);
      if (!readFileSync(shimPath).equals(out.shim))
        problems.push(`${JQ_SHIM_FILES.shimClasses} が、作り直したものと違う`);
    }
    if (problems.length > 0) {
      for (const p of problems) console.error(`classlib-patch --check: ${p}`);
      console.error(
        'java/shim を直したら npm run classlib:patch を実行してコミットする（JDK は java/JDK_VERSION の版）',
      );
      process.exit(1);
    }
    console.log(`classlib-patch --check: OK（${JQ_SHIM_DIR}）`);
    return;
  }
  mkdirSync(dir, { recursive: true });
  const classlibGz = gzipSync(out.classlib, { level: 9 });
  writeFileSync(classlibPath, classlibGz);
  writeFileSync(shimPath, out.shim);
  writeFileSync(
    path.join(dir, 'SHA256SUMS'),
    `${sha256(classlibGz)}  ${JQ_SHIM_FILES.compileClasslib}\n${sha256(out.shim)}  ${JQ_SHIM_FILES.shimClasses}\n`,
  );
  console.log(`classlib-patch: ${JQ_SHIM_DIR} を作った`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
