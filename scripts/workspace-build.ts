// 手元課題の作業フォルダの zip を作る（npm run workspace:build。設計書 6-7・12-3）。JDK は使わない。
// 出力: public/java-quest/java-quest.zip（全章。java-quest/ から始まる）、java-quest-chNN.zip（章ごと。chNN/ から始まる）
// 使い方: node scripts/workspace-build.ts [--all] [--content <dir>] [--out <dir>] [--dir <dir>]
//   --all: reviewed: false の課題も含める（開発用）
//   --dir: zip にせず、展開したフォルダをそこに書く（workspace-verify・手元での確認用）
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ProjectContent } from '../src/content/schema.ts';
import { formatIssues, toProjectContent } from './content-build.ts';
import { loadContent } from './lib/content.ts';
import { loadHarness } from './lib/harness-files.ts';
import { CONTENT_DIR, PUBLIC_DIR } from './lib/paths.ts';
import {
  chapterDirOf,
  readCheckTemplate,
  type WorkspaceFile,
  workspaceFiles,
  zipFiles,
} from './lib/workspace.ts';

export type WorkspaceBuild = {
  projects: ProjectContent[];
  contentVersion: string;
  files: WorkspaceFile[];
};

export function buildWorkspace(options: {
  contentDir: string;
  all: boolean;
  /** expected/*.txt が無くても止めない（workspace-verify --update） */
  allowMissingExpected?: boolean;
}): WorkspaceBuild {
  const content = loadContent(options.contentDir);
  const issues = content.issues.filter(
    (i) => !(options.allowMissingExpected && i.code === 'missing-expected'),
  );
  if (issues.length > 0 || !content.course) {
    throw new Error(`教材にエラーが ${issues.length} 件あります\n${formatIssues(issues)}`);
  }
  const projects = content.projects
    .filter((p) => options.all || p.front.reviewed)
    .map(toProjectContent)
    .sort((a, b) => a.chapter - b.chapter);
  const contentVersion = content.course.version;
  return {
    projects,
    contentVersion,
    files: workspaceFiles(projects, loadHarness('jdk'), readCheckTemplate(), contentVersion),
  };
}

export function writeFolder(files: WorkspaceFile[], dir: string): void {
  for (const f of files) {
    const target = path.join(dir, f.path);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, f.content, 'utf8');
  }
}

export function writeZips(build: WorkspaceBuild, outDir: string): string[] {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const written: string[] = [];
  if (build.projects.length === 0) return written;
  writeFileSync(path.join(outDir, 'java-quest.zip'), zipFiles(build.files, 'java-quest/'));
  written.push('java-quest.zip');
  for (const p of build.projects) {
    const dir = `${chapterDirOf(p)}/`;
    const files = build.files.filter((f) => f.path.startsWith(dir));
    const name = `java-quest-${chapterDirOf(p)}.zip`;
    writeFileSync(path.join(outDir, name), zipFiles(files, ''));
    written.push(name);
  }
  return written;
}

function argValue(args: string[], name: string): string | null {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : null;
}

function main() {
  const args = process.argv.slice(2);
  const build = buildWorkspace({
    contentDir: path.resolve(argValue(args, '--content') ?? CONTENT_DIR),
    all: args.includes('--all'),
  });
  const dir = argValue(args, '--dir');
  if (dir) {
    writeFolder(build.files, path.resolve(dir));
    console.log(`workspace-build: ${build.projects.length} 課題を ${dir} に書きました`);
    return;
  }
  const outDir = path.resolve(argValue(args, '--out') ?? path.join(PUBLIC_DIR, 'java-quest'));
  const written = writeZips(build, outDir);
  console.log(`workspace-build: ${build.projects.length} 課題、zip ${written.length} 個`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (e) {
    console.error(`workspace-build: ${(e as Error).message}`);
    process.exit(1);
  }
}
