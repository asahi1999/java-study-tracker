import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';

import type { ProjectContent } from '../../src/content/schema.ts';
import { loadHarness } from './harness-files.ts';
import {
  buildChapterCheckJava,
  buildCheckJava,
  buildLocalJqEntry,
  checkClassOf,
  readCheckTemplate,
  tasksJson,
  workspaceFiles,
  zipFiles,
} from './workspace.ts';

const project: ProjectContent = {
  id: 'p02',
  rev: 3,
  chapter: 2,
  title: '部屋ジェネレーター',
  source: 'compact',
  mainFile: 'Room.java',
  learnerFiles: ['Floor.java', 'Room.java'],
  stages: [
    {
      id: 'floor',
      n: 1,
      title: '床を描く',
      file: 'Floor.java',
      minutes: 15,
      mode: 'tests',
      cases: [],
      stepId: 'p02.floor',
      body: '',
      hints: [],
    },
    {
      id: 'room',
      n: 2,
      title: '部屋 "A"',
      file: 'Room.java',
      minutes: 20,
      mode: 'output',
      cases: [{ name: '5×3', stdin: '5 3\n', expected: '#####\n' }],
      stepId: 'p02.room',
      body: '',
      hints: [],
    },
  ],
  summary: null,
  starter: [
    { path: 'Floor.java', content: 'void main() {}\n' },
    { path: 'Room.java', content: 'void main() {}\n' },
  ],
  given: [],
  tests: 'final class JqProblemTests extends JqTests { void run(int s) {} }\n',
};

describe('buildCheckJava', () => {
  it('設定の部分だけを書き換える', () => {
    const out = buildCheckJava(readCheckTemplate(), project, '2026.12.01-1');
    expect(out).toContain('static final String PROJECT = "p02";');
    expect(out).toContain('static final int REV = 3;');
    expect(out).toContain('static final String[] LEARNER_FILES = {"Floor.java", "Room.java"};');
    expect(out).toContain('static final String[] STAGE_TITLES = {"床を描く", "部屋 \\"A\\""};');
    expect(out).not.toContain('"Hello.java"');
    expect(out.match(/@@CONFIG-BEGIN/g)).toHaveLength(1);
    expect(out).toContain('static String checkChars(');
  });

  it('章の Check.java はクラス名を章ごとにする（全体を開いても重複しない。ファイル名は Check.java のまま）', () => {
    expect(checkClassOf(project)).toBe('JqCheckCh02');
    expect(checkClassOf({ chapter: 0 })).toBe('JqCheckCh00');
    const out = buildChapterCheckJava(readCheckTemplate(), project, 'v');
    expect(out).toContain('final class JqCheckCh02 {');
    expect(out).not.toMatch(/\bclass Check\b/);
    expect(out).toContain('static final String PROJECT = "p02";');
  });

  it('雛形にクラスの宣言が無ければ止める', () => {
    expect(() =>
      buildChapterCheckJava(
        readCheckTemplate().replace('public class Check {', 'class X {'),
        project,
        'v',
      ),
    ).toThrow(/public class Check/);
  });
});

describe('buildLocalJqEntry', () => {
  it('output の段階があれば mainFile の main を呼ぶ', () => {
    expect(buildLocalJqEntry(project)).toContain('Class.forName("Room")');
  });
  it('全部 tests なら何もしない', () => {
    const allTests = { ...project, stages: [project.stages[0]] };
    expect(buildLocalJqEntry(allTests)).not.toContain('forName');
  });
});

describe('workspaceFiles と zip', () => {
  const files = workspaceFiles([project], loadHarness('jdk'), readCheckTemplate(), 'v');
  it('章のフォルダに、ひな形・Check.java・.jq・.vscode が入る（solution は入らない）', () => {
    const paths = files.map((f) => f.path);
    expect(paths).toEqual(
      expect.arrayContaining([
        'README.md',
        'VERSION',
        '.vscode/tasks.json',
        'ch02/Floor.java',
        'ch02/Room.java',
        'ch02/Check.java',
        'ch02/.jq/JqRun.java',
        'ch02/.jq/StdinBridge.java',
        'ch02/.jq/JqCases.java',
        'ch02/.jq/JqEntry.java',
        'ch02/.jq/JqProblemTests.java',
        'ch02/.vscode/tasks.json',
      ]),
    );
    expect(files.find((f) => f.path === 'ch02/Check.java')?.content).toContain(
      'final class JqCheckCh02 {',
    );
    expect(files.find((f) => f.path === 'ch02/.jq/StdinBridge.java')?.content).toContain(
      'System.setIn',
    );
  });

  it('既定のビルドタスクが java Check.java', () => {
    const tasks = JSON.parse(tasksJson('${workspaceFolder}')) as {
      tasks: { command: string; args: string[]; group: { isDefault: boolean } }[];
    };
    expect(tasks.tasks[0]).toMatchObject({
      command: 'java',
      args: ['Check.java'],
      group: { isDefault: true },
    });
  });

  it('同じ入力から同じ zip になる。中身が戻せる', () => {
    const a = zipFiles(files, 'java-quest/');
    const b = zipFiles(files, 'java-quest/');
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    const back = unzipSync(a);
    expect(strFromU8(back['java-quest/ch02/Room.java'])).toBe('void main() {}\n');
  });
});

describe('spring の課題（p09）', () => {
  const spring: ProjectContent = {
    ...project,
    id: 'p09',
    chapter: 9,
    source: 'spring',
    mainFile: 'HelloController.java',
    learnerFiles: ['HelloController.java', 'ScoreServiceTest.java'],
    stages: [{ ...project.stages[0], file: 'HelloController.java', stepId: 'p09.floor' }],
    starter: [
      { path: 'HelloController.java', content: 'class HelloController {}\n' },
      { path: 'ScoreServiceTest.java', content: 'class ScoreServiceTest {}\n' },
    ],
    given: [{ path: 'App.java', content: 'class App {}\n' }],
    tests: [
      'class JqStagesTest {',
      '    // @@CONFIG-BEGIN',
      '    static final String PROJECT = "x";',
      '    // @@CONFIG-END',
      '}',
      '',
    ].join('\n'),
  };
  const skeleton = [
    { path: 'pom.xml', content: '<project/>\n' },
    { path: 'mvnw', content: '#!/bin/sh\n', mode: 0o755 },
    { path: '.mvn/wrapper/maven-wrapper.properties', content: 'x=1\n' },
  ];
  const files = workspaceFiles([spring], loadHarness('jdk'), readCheckTemplate(), 'v', {
    p09: skeleton,
  });

  it('dungeon-web にプロジェクトを置き、Check.java と .jq は置かない', () => {
    const paths = files.map((f) => f.path);
    expect(paths).toEqual(
      expect.arrayContaining([
        'ch09/dungeon-web/pom.xml',
        'ch09/dungeon-web/mvnw',
        'ch09/dungeon-web/.mvn/wrapper/maven-wrapper.properties',
        'ch09/dungeon-web/src/main/java/com/example/dungeon/HelloController.java',
        'ch09/dungeon-web/src/main/java/com/example/dungeon/App.java',
        'ch09/dungeon-web/src/test/java/com/example/dungeon/ScoreServiceTest.java',
        'ch09/dungeon-web/src/test/java/com/example/dungeon/JqStagesTest.java',
        'ch09/.vscode/tasks.json',
      ]),
    );
    expect(paths.some((p) => p.startsWith('ch09/.jq/') || p === 'ch09/Check.java')).toBe(false);
    const judge = files.find((f) => f.path.endsWith('JqStagesTest.java'))?.content ?? '';
    expect(judge).toContain('static final String PROJECT = "p09";');
  });

  it('既定のビルドタスクが dungeon-web で sh mvnw test', () => {
    const tasks = JSON.parse(files.find((f) => f.path === 'ch09/.vscode/tasks.json')!.content) as {
      tasks: { command: string; args: string[]; options: { cwd: string } }[];
    };
    expect(tasks.tasks[0]).toMatchObject({
      command: 'sh',
      args: ['mvnw', 'test'],
      options: { cwd: '${workspaceFolder}/dungeon-web' },
    });
  });

  it('Windows では mvnw.cmd を cmd.exe で動かす', () => {
    const tasks = JSON.parse(files.find((f) => f.path === 'ch09/.vscode/tasks.json')!.content) as {
      tasks: { windows?: { command: string; args: string[] } }[];
    };
    expect(tasks.tasks[0].windows).toEqual({
      command: 'cmd.exe',
      args: ['/d', '/c', 'mvnw.cmd', 'test'],
    });
    const plain = JSON.parse(tasksJson('${workspaceFolder}')) as { tasks: object[] };
    expect(plain.tasks[0]).not.toHaveProperty('windows');
  });

  it('zip の mvnw に実行の権限（0755）が付く', () => {
    const zip = zipFiles(files, '');
    // 中央ディレクトリの外部属性（上位16ビットが Unix の mode）を探す
    const name = Buffer.from('ch09/dungeon-web/mvnw');
    const buf = Buffer.from(zip);
    let found = -1;
    for (let i = 0; i < buf.length - 46; i++) {
      if (buf.readUInt32LE(i) !== 0x02014b50) continue;
      const len = buf.readUInt16LE(i + 28);
      if (buf.subarray(i + 46, i + 46 + len).equals(name)) {
        found = (buf.readUInt32LE(i + 38) >>> 16) & 0o777;
        break;
      }
    }
    expect(found).toBe(0o755);
  });
});
