// 手元課題の作業フォルダを JDK で確かめる（npm run workspace:verify。設計書 6-9 の「手元課題」・12-1）。JDK 25 が要る。
//  1. 作業フォルダを一時フォルダに組み立てる（workspace-build と同じ中身）
//  2. 課題ごとに、ひな形のまま java Check.java → 段階1が FAIL、クリアコードは「なし」
//  3. solution/ を入れて java Check.java → 全段階 PASS、クリアコードが TypeScript の計算と同じ
//     （VS Code の Cmd+Shift+B と同じく、章のフォルダを cwd にして動かす。.vscode/tasks.json の中身も確かめる）
//  4. java/test-vectors/clear-code.json を、Check.java の計算で確かめる
//  5. 作業フォルダ全体の .java を1回の javac でまとめてコンパイルし、章をまたいでクラスが重複しないか確かめる
//     （VS Code で java-quest 全体を開いたときに、Java の拡張が同じ名前のクラスをエラーにしないように）。
//     ひな形のままと、模範解答を入れたあとの2回
//  6. 模範解答を Windows で保存したときの形（改行 CRLF・先頭に BOM）にしても、全段階 PASS になる
//  7. 2 で .jq-ask.md（質問文の下書き）を書き、3 で消す。2 はひな形を CRLF・BOM にして動かし、下書きに BOM が残らないこと
//  source: spring の課題（p09）は Check.java の代わりに sh mvnw test（判定は JqStagesTest）で 2・3 を確かめる。
//  Maven と依存のダウンロードが要り重いので、--spring か --only p09 のときだけ（CI は content-spring.yml。設計書 12-1）
// 使い方: node scripts/workspace-verify.ts [--all] [--only p02] [--update] [--spring]
//   --update: mode が output・both の段階の expected/<段階>-<i>.txt を、solution を JDK で動かした出力から作る
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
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

import type { ProjectContent } from '../src/content/schema.ts';
import { readCheckOutput } from '../src/domain/project/checkOutput.ts';
import { clearCode } from '../src/domain/project/clearCode.ts';
import { CONTENT_DIR, JAVA_DIR } from './lib/paths.ts';
import { chapterDirOf, SPRING_APP_DIR, springPathOf } from './lib/workspace.ts';
import { buildWorkspace, writeFolder } from './workspace-build.ts';

const RUN_MS = 60_000;
/** Check.java が、通らない段階があるときに章のフォルダに書く質問文の下書き（F-PROJ-5） */
const ASK_FILE = '.jq-ask.md';
/** sh mvnw test（初回は Maven と依存のダウンロードを含む） */
const MAVEN_MS = 900_000;

function java(
  args: string[],
  cwd: string,
  input = '',
): { out: string; stdout: string; code: number | null } {
  const r = spawnSync('java', args, { cwd, input, encoding: 'utf8', timeout: RUN_MS });
  return { out: `${r.stdout ?? ''}${r.stderr ?? ''}`, stdout: r.stdout ?? '', code: r.status };
}

type Report = { id: string; problems: string[] };

function checkTasks(dir: string, problems: string[], spring = false) {
  const tasks = JSON.parse(readFileSync(path.join(dir, '.vscode', 'tasks.json'), 'utf8')) as {
    tasks: { command: string; args: string[]; group: { kind: string; isDefault: boolean } }[];
  };
  const build = tasks.tasks.find((t) => t.group.kind === 'build' && t.group.isDefault);
  const want = spring ? 'sh mvnw test' : 'java Check.java';
  if (!build || [build.command, ...build.args].join(' ') !== want)
    problems.push(`.vscode/tasks.json の既定のビルドタスクが ${want} でない`);
}

/** spring の課題: sh mvnw test（-B: 色と進み具合の表示なし） */
function mvnTest(dir: string): { out: string; code: number | null } {
  const r = spawnSync('sh', ['mvnw', '-B', 'test'], {
    cwd: path.join(dir, SPRING_APP_DIR),
    encoding: 'utf8',
    timeout: MAVEN_MS,
    maxBuffer: 64 * 1024 * 1024,
  });
  return { out: `${r.stdout ?? ''}${r.stderr ?? ''}`, code: r.status };
}

function verifyProject(p: ProjectContent, root: string, contentDir: string): Report {
  const problems: string[] = [];
  const dir = path.join(root, chapterDirOf(p));
  const spring = p.source === 'spring';
  checkTasks(dir, problems, spring);
  const total = p.stages.length;
  const ref = { id: p.id, rev: p.rev, stageCount: total, maven: spring };
  const check = () => (spring ? mvnTest(dir) : java(['Check.java'], dir));

  // ひな形のまま（Check.java の課題は、Windows で保存した形 CRLF・BOM にして動かす）
  const askFile = path.join(dir, ASK_FILE);
  if (!spring) {
    for (const f of p.learnerFiles) {
      const code = readFileSync(path.join(dir, f), 'utf8');
      writeFileSync(path.join(dir, f), `\uFEFF${code.replace(/\r?\n/g, '\r\n')}`, 'utf8');
    }
  }
  const starter = check();
  const s = readCheckOutput(starter.out, ref);
  if (s.kind !== 'result') problems.push(`ひな形: 結果として読めない（${s.kind}）\n${starter.out}`);
  else if (s.passed !== 0 || s.stages[0]?.ok !== false)
    problems.push(`ひな形: 段階1が FAIL にならない\n${starter.out}`);
  // 通らない段階があれば、質問文の下書きを書く（自分のコードの BOM は外す）
  if (!spring) {
    if (!existsSync(askFile)) problems.push(`ひな形: ${ASK_FILE} を書かない\n${starter.out}`);
    else if (readFileSync(askFile, 'utf8').includes('\uFEFF'))
      problems.push(`ひな形: ${ASK_FILE} に BOM（U+FEFF）が残る`);
  }

  // 模範解答
  const solutionDir = path.join(contentDir, 'projects', p.id, 'solution');
  for (const f of p.learnerFiles)
    copyFileSync(path.join(solutionDir, f), path.join(dir, spring ? springPathOf(f) : f));
  const solved = check();
  const r = readCheckOutput(solved.out, ref);
  const want = clearCode(p.id, total, total, p.rev);
  if (r.kind !== 'result' || r.passed !== total)
    problems.push(`模範解答: 全段階が PASS にならない\n${solved.out}`);
  else if (!solved.out.includes(`クリアコード: ${want}`))
    problems.push(`模範解答: クリアコードが ${want} でない\n${solved.out}`);
  else if (r.stages.length !== total || r.stages.some((x) => !x.ok))
    problems.push(`模範解答: 段階の行が ${total} 個の PASS でない\n${solved.out}`);
  // 全部通ったら、前の下書きを消す
  if (!spring && existsSync(askFile)) problems.push(`模範解答: ${ASK_FILE} が残る`);

  // Windows で保存した形（CRLF・BOM）。Check.java が BOM を外し、行の数えも変わらないこと
  if (!spring) {
    const original = new Map(
      p.learnerFiles.map((f) => [f, readFileSync(path.join(dir, f), 'utf8')] as const),
    );
    for (const [f, code] of original)
      writeFileSync(path.join(dir, f), `\uFEFF${code.replace(/\r?\n/g, '\r\n')}`, 'utf8');
    const win = check();
    if (!win.out.includes(`クリアコード: ${want}`))
      problems.push(`模範解答（CRLF・BOM）: クリアコードが ${want} でない\n${win.out}`);
    // 全体のコンパイル（javac は BOM をエラーにする）のために戻す
    for (const [f, code] of original) writeFileSync(path.join(dir, f), code, 'utf8');
  }
  return { id: p.id, problems };
}

/** mode が output・both の段階の expected を、solution を JDK で動かした出力から作る */
function updateExpected(p: ProjectContent, contentDir: string) {
  const projectDir = path.join(contentDir, 'projects', p.id);
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'jq-expected-'));
  try {
    for (const f of [...p.learnerFiles, ...p.given.map((g) => g.path)]) {
      const from = p.learnerFiles.includes(f)
        ? path.join(projectDir, 'solution', f)
        : path.join(projectDir, 'given', f);
      copyFileSync(from, path.join(tmp, f));
    }
    mkdirSync(path.join(projectDir, 'expected'), { recursive: true });
    for (const stage of p.stages) {
      stage.cases.forEach((c, i) => {
        const r = java(['-Dstdout.encoding=UTF-8', stage.file], tmp, c.stdin);
        if (r.code !== 0) throw new Error(`${p.id}.${stage.id}: 模範解答が動かない\n${r.out}`);
        const file = path.join(projectDir, 'expected', `${stage.id}-${i + 1}.txt`);
        writeFileSync(file, r.stdout, 'utf8');
        console.log(`  更新: content/projects/${p.id}/expected/${stage.id}-${i + 1}.txt`);
      });
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** クリアコードの共通テストデータを、Check.java の計算（Java）で確かめる */
function verifyClearCodeVectors(): Report {
  const problems: string[] = [];
  const vectors = JSON.parse(
    readFileSync(path.join(JAVA_DIR, 'test-vectors', 'clear-code.json'), 'utf8'),
  ) as { codes: { projectId: string; passed: number; total: number; rev: number; code: string }[] };
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'jq-clear-code-'));
  try {
    copyFileSync(path.join(JAVA_DIR, 'workspace', 'Check.java'), path.join(tmp, 'Check.java'));
    const lines = vectors.codes.map(
      (v) =>
        `        System.out.println(Check.clearCode("${v.projectId}", ${v.passed}, ${v.total}, ${v.rev}));`,
    );
    writeFileSync(
      path.join(tmp, 'ClearCodeVectors.java'),
      [
        'class ClearCodeVectors {',
        '    public static void main(String[] a) {',
        ...lines,
        '    }',
        '}',
        '',
      ].join('\n'),
    );
    const r = java(['ClearCodeVectors.java'], tmp);
    const got = r.out.trim().split('\n');
    vectors.codes.forEach((v, i) => {
      if (got[i] !== v.code) problems.push(`${v.code} のはずが ${got[i] ?? '(なし)'}`);
    });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  return { id: 'clear-code.json', problems };
}

/**
 * 作業フォルダ全体の .java（ひな形・配るファイル・Check.java）を1回の javac でまとめてコンパイルする。
 * . で始まるフォルダ（.jq・.vscode）は除く。.jq はパッケージの名前にならないので、Java の拡張は
 * ソースとして数えない。spring の章は Maven のプロジェクトとして別に読まれるので除く
 */
function compileWhole(root: string, projects: ProjectContent[], label: string): Report {
  const problems: string[] = [];
  const skip = new Set(projects.filter((p) => p.source === 'spring').map(chapterDirOf));
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) {
        if (!name.startsWith('.') && !(dir === root && skip.has(name))) walk(full);
      } else if (name.endsWith('.java')) files.push(full);
    }
  };
  walk(root);
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'jq-whole-'));
  try {
    const argFile = path.join(tmp, 'files.txt');
    writeFileSync(argFile, files.map((f) => JSON.stringify(f)).join('\n'), 'utf8');
    const r = spawnSync(
      'javac',
      ['-encoding', 'UTF-8', '-proc:none', '-nowarn', '-d', path.join(tmp, 'out'), `@${argFile}`],
      { encoding: 'utf8', timeout: RUN_MS },
    );
    if (r.status !== 0)
      problems.push(
        `全体を1回でコンパイルできない（${files.length} ファイル）\n${r.stdout ?? ''}${r.stderr ?? ''}`,
      );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  return { id: `全体のコンパイル（${label}）`, problems };
}

function argValue(args: string[], name: string): string | null {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : null;
}

function main() {
  const args = process.argv.slice(2);
  const only = argValue(args, '--only');
  const update = args.includes('--update');
  const withSpring = args.includes('--spring') || only !== null;
  const contentDir = CONTENT_DIR;
  // 検証は公開前の課題も含める（content-verify と同じく、作っている途中の教材も確かめる）
  const build = buildWorkspace({ contentDir, all: true, allowMissingExpected: update });
  const projects = build.projects.filter(
    (p) => (!only || p.id === only) && (withSpring || p.source !== 'spring'),
  );
  for (const p of build.projects)
    if (!withSpring && p.source === 'spring')
      console.log(`SKIP ${p.id}（Spring Boot。--spring か --only ${p.id} で確かめる）`);
  if (update) {
    for (const p of projects) updateExpected(p, contentDir);
    console.log(
      'workspace-verify: expected を作り直しました。もう一度 --update なしで流してください',
    );
    return;
  }
  const reports: Report[] = [verifyClearCodeVectors()];
  const root = mkdtempSync(path.join(os.tmpdir(), 'jq-workspace-'));
  try {
    writeFolder(build.files, root);
    reports.push(compileWhole(root, build.projects, 'ひな形'));
    for (const p of projects) reports.push(verifyProject(p, root, contentDir));
    reports.push(compileWhole(root, build.projects, '模範解答を入れたあと'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  let ng = 0;
  for (const r of reports) {
    if (r.problems.length === 0) console.log(`OK  ${r.id}`);
    else {
      ng++;
      console.log(`NG  ${r.id}\n${r.problems.map((x) => `    ${x}`).join('\n')}`);
    }
  }
  console.log(`workspace-verify: ${reports.length - ng} OK、${ng} NG`);
  if (ng > 0) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
