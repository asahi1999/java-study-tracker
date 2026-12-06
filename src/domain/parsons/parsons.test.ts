import { describe, expect, it } from 'vitest';

import {
  assembleParsons,
  distractorLines,
  orderFromCode,
  parsonsBlocks,
  readParsonsOrder,
  solutionLines,
} from './parsons';

const SOLUTION = 'void main() {\n    int a = 1;\n\n    IO.println(a);   \n}\n';

describe('並べ替えの行（F-STEP-5）', () => {
  it('空行を除き、行末の空白を落とす。字下げは残す', () => {
    expect(solutionLines(SOLUTION)).toEqual([
      'void main() {',
      '    int a = 1;',
      '    IO.println(a);',
      '}',
    ]);
    expect(distractorLines('  int a = 2;\r\n\r\n')).toEqual(['  int a = 2;']);
  });

  it('同じ種なら毎回同じ順。模範解答の行とダミーの行が全部入る', () => {
    const lines = solutionLines(SOLUTION);
    const a = parsonsBlocks('ch01.x@1', lines, ['    int a = 2;']);
    const b = parsonsBlocks('ch01.x@1', lines, ['    int a = 2;']);
    expect(a).toEqual(b);
    expect([...a].sort()).toEqual([...lines, '    int a = 2;'].sort());
  });

  it('かき混ぜても模範解答の順のままにはしない', () => {
    const lines = ['a', 'b', 'c'];
    for (let i = 0; i < 50; i++) {
      const blocks = parsonsBlocks(`seed-${i}`, lines, []);
      expect(blocks).not.toEqual(lines);
    }
  });

  it('並べた行からコードを作る（最後に改行）。何も無ければ空', () => {
    expect(assembleParsons(['b', 'a'], [1, 0])).toBe('a\nb\n');
    expect(assembleParsons(['a'], [])).toBe('');
  });

  it('書きかけの並びを読む。壊れたもの・範囲の外・重複は空にする', () => {
    expect(readParsonsOrder('[2,0]', 3)).toEqual([2, 0]);
    expect(readParsonsOrder(undefined, 3)).toEqual([]);
    expect(readParsonsOrder('{', 3)).toEqual([]);
    expect(readParsonsOrder('[3]', 3)).toEqual([]);
    expect(readParsonsOrder('[1,1]', 3)).toEqual([]);
    expect(readParsonsOrder('[0.5]', 3)).toEqual([]);
    expect(readParsonsOrder('{"a":1}', 3)).toEqual([]);
  });

  it('rev が変わった書きかけは、組み立てたコードの文字から今の行を探し直す（最終レビュー L1）', () => {
    const blocks = ['}', 'int a = 1;', 'void main() {', 'IO.println(a);', 'int a = 1;'];
    const code = 'void main() {\nint a = 1;\nint a = 1;\nIO.println(b);\n}\n';
    // 同じ文字の行は別々の行に当てる。今の行に無い行（IO.println(b);）は落とす
    expect(orderFromCode(code, blocks)).toEqual([2, 1, 4, 0]);
    expect(orderFromCode(undefined, blocks)).toEqual([]);
  });
});
