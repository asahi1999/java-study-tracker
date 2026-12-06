// 作業フォルダの Check.java（java/workspace/Check.java）が、アプリと約束した形を出すこと（後続 F-PROJ-5・6）
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { ASK_REQUESTS, ENVIRONMENT_TEXT } from '../../src/domain/ask/askText.ts';
import { JAVA_DIR } from './paths.ts';

const java = readFileSync(path.join(JAVA_DIR, 'workspace', 'Check.java'), 'utf8');

describe('Check.java', () => {
  it('段階が1つでも通ったら、#/clear/<クリアコード> の URL を出す（アプリの ClearPage が読む）', () => {
    expect(java).toContain('static final String APP_URL = "https://');
    expect(java).toMatch(
      /if \(passed > 0\) System\.out\.println\([^;]*APP_URL \+ "#\/clear\/" \+ clearCode\(PROJECT, passed, count, REV\)\);/,
    );
  });

  it('質問文の下書き（.jq-ask.md）の文が、アプリの質問文と同じ（後続 F-PROJ-5）', () => {
    const literal = (name: string) =>
      new RegExp(`static final String ${name} = "([^"]*)";`).exec(java)?.[1];
    expect(literal('ASK_HINT')).toBe(ASK_REQUESTS.find((r) => r.value === 'hint')?.text);
    expect(literal('ASK_ENVIRONMENT')).toBe(ENVIRONMENT_TEXT.local);
    expect(literal('ASK_INTRO')).toBe('Java を学んでいる初学者です。');
    expect(literal('ASK_COMPACT')).toBe(
      '`void main()` の形（コンパクトソース）で書いています。`public class Main` の形にしないでください。',
    );
    expect(
      readFileSync(path.join(JAVA_DIR, '..', 'src', 'domain', 'ask', 'askText.ts'), 'utf8'),
    ).toContain(literal('ASK_COMPACT'));
    expect(java).toContain('static final String ASK_FILE = ".jq-ask.md";');
  });
});
