import { describe, expect, it } from 'vitest';

import vectors from '../../../java/test-vectors/clear-code.json';
import { clearCode, findClearCode, fnv1a32, verifyClearCode } from './clearCode';

describe('clearCode（java/test-vectors/clear-code.json）', () => {
  it.each(vectors.codes)('$code', (v) => {
    expect(clearCode(v.projectId, v.passed, v.total, v.rev)).toBe(v.code);
  });

  it('FNV-1a 32bit の既知の値', () => {
    expect(fnv1a32('')).toBe(0x811c9dc5);
    expect(fnv1a32('a')).toBe(0xe40c292c);
  });
});

describe('findClearCode', () => {
  it('文の中から取り出す。小文字でも読む', () => {
    expect(findClearCode('クリアコード: JQ1-p03-1/3-71VF\n')).toEqual({
      projectId: 'p03',
      passed: 1,
      total: 3,
      check: '71VF',
    });
    expect(findClearCode('jq1-p03-1/3-71vf')?.check).toBe('71VF');
    expect(findClearCode('なし')).toBeNull();
  });
});

describe('verifyClearCode', () => {
  const code = (s: string) => findClearCode(s)!;
  it('今の rev で合えば記録できる', () => {
    expect(verifyClearCode(code('JQ1-p03-1/3-71VF'), 'p03', 1, 3)).toEqual({
      kind: 'ok',
      passed: 1,
      total: 3,
      oldRev: false,
    });
  });
  it('1つ前の rev で合えば、古い作業フォルダとして記録する', () => {
    const old = clearCode('p02', 2, 3, 1);
    expect(verifyClearCode(code(old), 'p02', 2, 3)).toMatchObject({ kind: 'ok', oldRev: true });
  });
  it('打ち間違い・別の課題・段階の数の違いは弾く', () => {
    expect(verifyClearCode(code('JQ1-p03-1/3-71VG'), 'p03', 1, 3).kind).toBe('mismatch');
    expect(verifyClearCode(code('JQ1-p03-2/3-71VF'), 'p03', 1, 3).kind).toBe('mismatch');
    expect(verifyClearCode(code('JQ1-p03-1/3-71VF'), 'p02', 1, 3)).toEqual({
      kind: 'other-project',
      projectId: 'p03',
    });
    expect(verifyClearCode(code(clearCode('p03', 1, 4, 1)), 'p03', 1, 3).kind).toBe('mismatch');
  });
});
