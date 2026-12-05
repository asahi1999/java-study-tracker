import { describe, expect, it } from 'vitest';

import { readCheckOutput } from './checkOutput';
import { clearCode } from './clearCode';

const p02 = { id: 'p02', rev: 1, stageCount: 3 };

// Check.java の実際の出力（scripts/workspace-verify.ts で JDK 25 から取った形）
const partial = [
  'JQ-CHECK 2 p02 rev1 content 2026.12.01-1',
  '[1/3] 床を描く ................... PASS',
  '[2/3] 壁で囲む ................... FAIL',
  '      テスト「部屋 5×4」',
  '      期待:',
  '        #####',
  '[3/3] 松明と扉を置く ............. FAIL',
  `クリアコード: ${clearCode('p02', 1, 3, 1)}`,
  'アプリの手元課題の画面に、クリアコード（またはこの出力まるごと）を貼ってください。',
].join('\n');

describe('readCheckOutput', () => {
  it('出力まるごと: 段階の行とクリアコードを読む', () => {
    expect(readCheckOutput(partial, p02)).toEqual({
      kind: 'result',
      passed: 1,
      total: 3,
      stages: [
        { n: 1, title: '床を描く', ok: true },
        { n: 2, title: '壁で囲む', ok: false },
        { n: 3, title: '松明と扉を置く', ok: false },
      ],
      oldRev: false,
    });
  });

  it('クリアコードだけ', () => {
    expect(readCheckOutput(`  ${clearCode('p02', 3, 3, 1)}  `, p02)).toMatchObject({
      kind: 'result',
      passed: 3,
      stages: [],
    });
  });

  it('CRLF でも読む', () => {
    expect(readCheckOutput(partial.replace(/\n/g, '\r\n'), p02)).toMatchObject({ passed: 1 });
  });

  it('クリアコード: なし は 0 段階', () => {
    const text = 'JQ-CHECK 2 p02 rev1 content x\n[1/3] 床を描く .... FAIL\nクリアコード: なし\n';
    expect(readCheckOutput(text, p02)).toMatchObject({ kind: 'result', passed: 0, total: 3 });
  });

  it('別の課題の出力・クリアコードは記録しない', () => {
    expect(readCheckOutput(partial.replace('p02 rev1', 'p01 rev1'), p02)).toEqual({
      kind: 'other-project',
      projectId: 'p01',
    });
    expect(readCheckOutput(clearCode('p01', 1, 3, 1), p02)).toEqual({
      kind: 'other-project',
      projectId: 'p01',
    });
  });

  it('打ち間違いのクリアコードは弾く', () => {
    expect(readCheckOutput('JQ1-p02-1/3-ZZZZ', p02).kind).toBe('mismatch');
  });

  it('古い rev の作業フォルダ', () => {
    const text = `JQ-CHECK 2 p02 rev1 content x\nクリアコード: ${clearCode('p02', 2, 3, 1)}`;
    expect(readCheckOutput(text, { ...p02, rev: 2 })).toMatchObject({ passed: 2, oldRev: true });
  });

  it('コンパイルエラー（日本語の JDK の文言のまま）', () => {
    const text = [
      'JQ-CHECK 2 p02 rev1 content x',
      'コンパイルエラーです。',
      "JQ-COMPILE Room.java:12: ';'がありません",
      'クリアコード: なし',
    ].join('\n');
    expect(readCheckOutput(text, p02)).toEqual({
      kind: 'compile-error',
      errors: [{ file: 'Room.java', line: 12, message: "';'がありません" }],
    });
  });

  it('途中まで・何も無い', () => {
    expect(
      readCheckOutput('JQ-CHECK 2 p02 rev1 content x\n[1/3] 床を描く ... PASS', p02).kind,
    ).toBe('unfinished');
    expect(readCheckOutput('hello', p02).kind).toBe('nothing');
  });
});
