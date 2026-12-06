// 作業フォルダの Check.java（java/workspace/Check.java）が、アプリと約束した形を出すこと（後続 F-PROJ-6）
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { JAVA_DIR } from './paths.ts';

const java = readFileSync(path.join(JAVA_DIR, 'workspace', 'Check.java'), 'utf8');

describe('Check.java', () => {
  it('段階が1つでも通ったら、#/clear/<クリアコード> の URL を出す（アプリの ClearPage が読む）', () => {
    expect(java).toContain('static final String APP_URL = "https://');
    expect(java).toMatch(
      /if \(passed > 0\) System\.out\.println\([^;]*APP_URL \+ "#\/clear\/" \+ clearCode\(PROJECT, passed, count, REV\)\);/,
    );
  });
});
