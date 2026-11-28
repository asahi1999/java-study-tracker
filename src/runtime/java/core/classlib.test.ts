import { describe, expect, it } from 'vitest';

import { decodeEntries, encodeEntries, shimClassMap } from './classlib.ts';

describe('classlib の入れ物', () => {
  it('並べたものを読むと元に戻る（名前は UTF-8、長さはビッグエンディアン）', () => {
    const entries = [
      { name: 'java/util/Scanner.class', data: new Uint8Array([0xca, 0xfe, 0xba, 0xbe]) },
      { name: 'a/勇者.class', data: new Uint8Array([]) },
    ];
    const bytes = encodeEntries(entries);
    expect(Array.from(bytes.slice(0, 2))).toEqual([0, 23]);
    expect(decodeEntries(bytes)).toEqual(entries);
    expect(Array.from(shimClassMap(bytes)['java/util/Scanner.class'])).toEqual([-54, -2, -70, -66]);
  });

  it('途中で切れていたらエラー', () => {
    const bytes = encodeEntries([{ name: 'x.class', data: new Uint8Array([1, 2, 3]) }]);
    expect(() => decodeEntries(bytes.slice(0, bytes.length - 1))).toThrow(/形が違う/);
  });
});
