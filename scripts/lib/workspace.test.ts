import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';

import type { ProjectContent } from '../../src/content/schema.ts';
import { loadHarness } from './harness-files.ts';
import {
  buildCheckJava,
  buildLocalJqEntry,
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
