import { describe, expect, it } from 'vitest';

import { compareLines, scannerProgram } from './harness-vectors.ts';

describe('scannerProgram', () => {
  it('入力を StdinBridge で渡し、呼び出しごとに値か例外の型を出す', () => {
    const java = scannerProgram([{ name: 'a', input: '5\n', calls: ['nextInt', 'new', 'close'] }]);
    expect(java).toContain('StdinBridge.set("5\\n");');
    expect(java).toContain('String v = show(sc.nextInt());');
    expect(java).toContain('sc.close();');
    expect(java).toContain('System.exit(0);');
  });

  it('知らない呼び出しはエラー', () => {
    expect(() => scannerProgram([{ name: 'a', input: '', calls: ['nextFloat'] }])).toThrow(
      /知らない呼び出し nextFloat/,
    );
  });
});

describe('compareLines', () => {
  it('違う行の名前を返す', () => {
    expect(compareLines(['x', 'y'], '1\n2\n', '1\n3\n')).toEqual([
      '「y」が JDK と teavm で違う（JDK: 2、teavm: 3）',
    ]);
  });
});
