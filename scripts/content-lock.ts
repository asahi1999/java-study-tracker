// content/ids.lock を書き直す（npm run content:lock。設計書 6-8）。
// 新しく公開した ID を足し、rev を上げたものを更新する。rev が同じで中身だけ変わったもの・無くなったものは書き直さない
// （それぞれ「rev を上げる」「ids.lock の行を手で消す」を content-build が求める）
// 使い方: node scripts/content-lock.ts [--content <dir>]
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { formatIssues } from './content-build.ts';
import { loadContent } from './lib/content.ts';
import { readLock, updateLock, writeLock } from './lib/ids-lock.ts';
import { CONTENT_DIR } from './lib/paths.ts';

export function runLock(contentDir: string): { ok: boolean; message: string } {
  const content = loadContent(contentDir);
  const others = content.issues.filter(
    (i) => i.code !== 'ids-lock' && i.code !== 'missing-expected',
  );
  if (others.length > 0) {
    return {
      ok: false,
      message: `content:lock: 先に教材のエラーを直す（${others.length} 件）\n${formatIssues(others)}`,
    };
  }
  const before = readLock(contentDir);
  const after = updateLock(content, before);
  const changed = after !== before;
  if (changed) writeLock(contentDir, after);
  const done = changed ? 'ids.lock を書き直した（git diff で確かめる）' : '変更なし';
  const rest = loadContent(contentDir).issues.filter((i) => i.file === 'ids.lock');
  return {
    ok: rest.length === 0,
    message:
      rest.length === 0
        ? `content:lock: ${done}`
        : `content:lock: ${done}。まだ直すものがある\n${formatIssues(rest)}`,
  };
}

function main() {
  const args = process.argv.slice(2);
  const i = args.indexOf('--content');
  const dir = i >= 0 && args[i + 1] ? path.resolve(args[i + 1]) : CONTENT_DIR;
  const r = runLock(dir);
  (r.ok ? console.log : console.error)(r.message);
  process.exit(r.ok ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
