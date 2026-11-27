import { gzipSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { decodeEntries, encodeEntries } from '../src/runtime/java/core/classlib.ts';
import { buildPatched } from './classlib-patch.ts';

const entry = (name: string, byte: number) => ({ name, data: new Uint8Array([byte]) });

describe('buildPatched', () => {
  it('org/teavm/ を除き（JSBody などを javac に見せない）、代わりのクラスを最後に足す', () => {
    const sdk = gzipSync(
      encodeEntries([
        entry('java/lang/String.class', 1),
        entry('org/teavm/jso/JSBody.class', 2),
        entry('java/util/Scanner.class', 3),
      ]),
    );
    const out = buildPatched(sdk, [entry('java/util/Scanner.class', 9)]);
    expect(decodeEntries(out.classlib).map((e) => [e.name, e.data[0]])).toEqual([
      ['java/lang/String.class', 1],
      ['java/util/Scanner.class', 9],
    ]);
    expect(decodeEntries(out.shim).map((e) => e.name)).toEqual(['java/util/Scanner.class']);
  });
});
