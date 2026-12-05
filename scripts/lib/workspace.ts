// 手元課題の作業フォルダ（設計書 6-7 の「作業フォルダ」）を組み立てる。JDK は使わない（12-3）。
//   java-quest/
//     README.md  VERSION  .vscode/{tasks.json,settings.json}
//     chNN/  <ひな形のファイル>  <配るファイル>  Check.java  .jq/  .vscode/
// Check.java は java/workspace/Check.java の設定の部分（@@CONFIG-BEGIN〜END）を書き換えて作る。
// .jq/ には、ハーネス（JDK 版）・JqCases.java・JqEntry.java・JqProblemTests.java（Tests.java があれば）を入れる
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { strToU8, type Zippable, zipSync } from 'fflate';

import type { ProjectContent } from '../../src/content/schema.ts';
import { generateJqCases, type HarnessSources } from '../../src/domain/java/harness.ts';
import { toJavaStringLiteral } from '../../src/domain/java/javaString.ts';
import { JAVA_DIR } from './paths.ts';

export type WorkspaceFile = { path: string; content: string };

/** 作業フォルダの中の章のフォルダ名（p02 → ch02） */
export function chapterDirOf(project: Pick<ProjectContent, 'chapter'>): string {
  return `ch${String(project.chapter).padStart(2, '0')}`;
}

export function readCheckTemplate(javaDir = JAVA_DIR): string {
  return readFileSync(path.join(javaDir, 'workspace', 'Check.java'), 'utf8');
}

const javaArray = (items: string[]) => `{${items.map(toJavaStringLiteral).join(', ')}}`;

/** Check.java の設定の部分を、この課題の値に書き換える */
export function buildCheckJava(
  template: string,
  project: ProjectContent,
  contentVersion: string,
): string {
  const begin = template.indexOf('// @@CONFIG-BEGIN');
  const end = template.indexOf('// @@CONFIG-END');
  if (begin < 0 || end < 0) throw new Error('Check.java の雛形に @@CONFIG の印が無い');
  const lineStart = template.lastIndexOf('\n', begin) + 1;
  const indent = template.slice(lineStart, begin);
  const source = project.source === 'class' ? 'class' : 'compact';
  const config = [
    `// @@CONFIG-BEGIN（workspace-build が書き換える）`,
    `static final String PROJECT = ${toJavaStringLiteral(project.id)};`,
    `static final int REV = ${project.rev};`,
    `static final String CONTENT = ${toJavaStringLiteral(contentVersion)};`,
    `static final String SOURCE = ${toJavaStringLiteral(source)};`,
    `static final String[] LEARNER_FILES = ${javaArray(project.learnerFiles)};`,
    `static final String[] GIVEN_FILES = ${javaArray(project.given.map((g) => g.path))};`,
    `static final String[] STAGE_TITLES = ${javaArray(project.stages.map((s) => s.title))};`,
  ]
    .map((l, i) => (i === 0 ? l : indent + l))
    .join('\n');
  return template.slice(0, begin) + config + '\n' + template.slice(end);
}

/**
 * 判定の入口（JqEntry）。手元では学習者のコードが変わるので、main の形（引数の有無・static か）を
 * その場で調べて呼ぶ（リフレクション）。全部の段階が tests なら「そのまま実行」はしない
 */
export function buildLocalJqEntry(project: ProjectContent): string {
  const allTests = project.stages.every((s) => s.mode === 'tests');
  const className = project.mainFile.replace(/\.java$/, '');
  const body = allTests
    ? ['        // 全部の段階がテスト関数なので、そのまま実行はしない']
    : [
        `        Class<?> c = Class.forName(${toJavaStringLiteral(className)});`,
        '        java.lang.reflect.Method m;',
        '        Object[] args;',
        '        try {',
        '            m = c.getDeclaredMethod("main", String[].class);',
        '            args = new Object[] {new String[0]};',
        '        } catch (NoSuchMethodException e) {',
        '            m = c.getDeclaredMethod("main");',
        '            args = new Object[0];',
        '        }',
        '        m.setAccessible(true);',
        '        Object target = null;',
        '        if (!java.lang.reflect.Modifier.isStatic(m.getModifiers())) {',
        '            java.lang.reflect.Constructor<?> k = c.getDeclaredConstructor();',
        '            k.setAccessible(true);',
        '            target = k.newInstance();',
        '        }',
        '        try {',
        '            m.invoke(target, args);',
        '        } catch (java.lang.reflect.InvocationTargetException e) {',
        '            throw e.getCause();',
        '        }',
      ];
  return [
    '// workspace-build が作る。手で直さない',
    'final class JqEntry {',
    '    static void run() throws Throwable {',
    ...body,
    '    }',
    '}',
    '',
  ].join('\n');
}

export function buildLocalJqCases(project: ProjectContent): string {
  return generateJqCases({
    step: project.id,
    rev: project.rev,
    source: project.source === 'class' ? 'class' : 'compact',
    stdin: '',
    learnerFileNames: [...project.learnerFiles, ...project.given.map((g) => g.path)],
    stages: project.stages.map((s) => ({
      n: s.n,
      cases: s.cases.map((c) => ({ name: c.name, stdin: c.stdin, expected: c.expected })),
    })),
    hasTests: project.tests !== null,
  });
}

/** Cmd+Shift+B（既定のビルドタスク）で java Check.java を動かす */
export function tasksJson(cwd: string): string {
  return `${JSON.stringify(
    {
      version: '2.0.0',
      tasks: [
        {
          label: '判定する（java Check.java）',
          type: 'process',
          command: 'java',
          args: ['Check.java'],
          options: { cwd },
          group: { kind: 'build', isDefault: true },
          presentation: { reveal: 'always', panel: 'shared', clear: true, focus: false },
          problemMatcher: [],
        },
      ],
    },
    null,
    2,
  )}\n`;
}

export const SETTINGS_JSON = `${JSON.stringify(
  {
    'files.encoding': 'utf8',
    'files.eol': '\n',
    // 判定用のファイルは見なくてよいので隠す（消さない）
    'files.exclude': { '**/.jq': true },
    'search.exclude': { '**/.jq': true },
  },
  null,
  2,
)}\n`;

export function workspaceReadme(projects: ProjectContent[]): string {
  const rows = projects.map(
    (p) =>
      `- ${chapterDirOf(p)}/ … ${p.id} ${p.title}（${p.stages.length}段階。書くファイル: ${[
        ...new Set(p.stages.map((s) => s.file)),
      ].join('・')}）`,
  );
  return [
    '# java-quest（手元課題の作業フォルダ）',
    '',
    'Java ダンジョン工房の手元課題を、VS Code と JDK 25 で解くフォルダです。',
    '',
    '## 開き方',
    '',
    '1. このフォルダをホーム（~/java-quest）に置きます。',
    '2. VS Code で章のフォルダを開きます。例: `code ~/java-quest/ch00`',
    '3. 「作成者を信頼しますか」と聞かれたら、信頼する（Yes, I trust the authors）を選びます。信頼しないと `Cmd+Shift+B` が動きません。',
    '4. 課題のファイルを書きます。',
    '5. `Cmd+Shift+B` を押します。`java Check.java` が動きます。',
    '6. クリアコード（またはターミナルの出力まるごと）を、アプリの手元課題の画面に貼ります。',
    '',
    'ターミナルで動かすときは、章のフォルダで `java Check.java` と打ちます。',
    '',
    '## 中身',
    '',
    ...rows,
    '',
    '- `Check.java` は判定用です。直さないでください。',
    '- `.jq/` は判定用のファイルです（VS Code では隠しています）。消さないでください。',
    '',
    '## よくあるつまずき',
    '',
    '- `java -version` で `Unable to locate a Java Runtime` と出る … JDK 25 が入っていません。Temurin 25（adoptium.net）を入れます。',
    "- `code: command not found` … VS Code で `Cmd+Shift+P` を押し、「Shell Command: Install 'code' command in PATH」を選びます。メニューの File → Open Folder… で章のフォルダを開いてもかまいません。",
    '- VS Code の Java の拡張が赤い波線を出すことがあります。判定は `Cmd+Shift+B` の結果を見ます。',
    '- `コンパイラが見つかりません` … JRE ではなく JDK を入れます。',
    '- `判定用のフォルダ .jq が見つかりません` … 章のフォルダ（Check.java のあるフォルダ）で動かします。',
    '- 新しい zip で上書きするときは、前のフォルダの名前を変えてから展開します（書いたコードを残すため）。',
    '',
  ].join('\n');
}

export function versionText(contentVersion: string, projects: ProjectContent[]): string {
  return [`content ${contentVersion}`, ...projects.map((p) => `${p.id} rev${p.rev}`), ''].join(
    '\n',
  );
}

/** 1つの課題の章のフォルダ（chNN/ の中身。パスは chNN/ から始まる） */
export function chapterFiles(
  project: ProjectContent,
  harness: HarnessSources,
  template: string,
  contentVersion: string,
): WorkspaceFile[] {
  const dir = chapterDirOf(project);
  const files: WorkspaceFile[] = [
    ...project.starter.map((f) => ({ path: `${dir}/${f.path}`, content: f.content })),
    ...project.given.map((f) => ({ path: `${dir}/${f.path}`, content: f.content })),
    { path: `${dir}/Check.java`, content: buildCheckJava(template, project, contentVersion) },
    ...harness.files.map((f) => ({ path: `${dir}/.jq/${f.path}`, content: f.content })),
    { path: `${dir}/.jq/JqCases.java`, content: buildLocalJqCases(project) },
    { path: `${dir}/.jq/JqEntry.java`, content: buildLocalJqEntry(project) },
    { path: `${dir}/.vscode/tasks.json`, content: tasksJson('${workspaceFolder}') },
    { path: `${dir}/.vscode/settings.json`, content: SETTINGS_JSON },
  ];
  if (project.tests !== null)
    files.push({ path: `${dir}/.jq/JqProblemTests.java`, content: project.tests });
  return files;
}

/** 全章の作業フォルダ（パスは java-quest/ からの相対） */
export function workspaceFiles(
  projects: ProjectContent[],
  harness: HarnessSources,
  template: string,
  contentVersion: string,
): WorkspaceFile[] {
  return [
    { path: 'README.md', content: workspaceReadme(projects) },
    { path: 'VERSION', content: versionText(contentVersion, projects) },
    // 全体を開いたときも、開いているファイルのフォルダで判定する
    { path: '.vscode/tasks.json', content: tasksJson('${fileDirname}') },
    { path: '.vscode/settings.json', content: SETTINGS_JSON },
    ...projects.flatMap((p) => chapterFiles(p, harness, template, contentVersion)),
  ];
}

/** ファイルの時刻を固定する（同じ入力から同じ zip にする） */
const FIXED_TIME = new Date('2026-01-01T00:00:00Z');

/** zip にする。prefix はすべてのパスの前に付けるフォルダ名（'java-quest/' など。空でもよい） */
export function zipFiles(files: WorkspaceFile[], prefix: string): Uint8Array {
  const tree: Zippable = {};
  for (const f of [...files].sort((a, b) => a.path.localeCompare(b.path))) {
    tree[prefix + f.path] = [strToU8(f.content), { mtime: FIXED_TIME, level: 9 }];
  }
  return zipSync(tree, { mtime: FIXED_TIME });
}
