import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { itemKey } from './verify-cache.ts';

describe('itemKey', () => {
  let dir: string | null = null;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = null;
  });

  it('問題のフォルダのファイルか、検証の仕組みが変わればキーが変わる', () => {
    dir = mkdtempSync(path.join(os.tmpdir(), 'jq-cache-'));
    const p = path.join(dir, 'ch00', 'a');
    const write = (name: string, text: string) => {
      const f = path.join(p, name);
      rmSync(f, { force: true });
      mkdirSync(path.dirname(f), { recursive: true });
      writeFileSync(f, text);
    };
    write('Solution.java', 'void main() {}');
    const a = itemKey('system-1', dir, [p]);
    expect(itemKey('system-1', dir, [p])).toBe(a);
    expect(itemKey('system-2', dir, [p])).not.toBe(a);
    write('expected/1.txt', 'x');
    expect(itemKey('system-1', dir, [p])).not.toBe(a);
  });
});
