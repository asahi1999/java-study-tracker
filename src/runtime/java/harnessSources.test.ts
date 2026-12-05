import { describe, expect, it } from 'vitest';

import { browserHarness, jdkHarness } from './harnessSources.ts';

// java/harness/*.java を足したら harnessSources.ts の ?raw の import にも足す
const harnessFiles = Object.keys(import.meta.glob('../../../java/harness/*.java')).map((p) =>
  p.slice(p.lastIndexOf('/') + 1),
);

describe('browserHarness', () => {
  it('java/harness の全ファイルと、ブラウザ版の JqIsolate・StdinBridge を持つ', () => {
    expect(browserHarness.files.map((f) => f.path).sort()).toEqual(
      [...harnessFiles, 'JqIsolate.java', 'StdinBridge.java'].sort(),
    );
    for (const f of browserHarness.files) expect(f.content).toMatch(/^(?:final |abstract )class /m);
    const bridge = browserHarness.files.find((f) => f.path === 'StdinBridge.java');
    expect(bridge?.content).not.toContain('System.setIn('); // teavm-javac には無い
  });
});

describe('jdkHarness（手元で実行する JqCheck.java 用）', () => {
  it('java/harness の全ファイルと、JDK 版の JqIsolate・StdinBridge を持つ', () => {
    expect(jdkHarness.files.map((f) => f.path).sort()).toEqual(
      [...harnessFiles, 'JqIsolate.java', 'StdinBridge.java'].sort(),
    );
    const bridge = jdkHarness.files.find((f) => f.path === 'StdinBridge.java');
    expect(bridge?.content).toContain('System.setIn(');
    // 単位ごとに状態を新しくする（コードレビュー 2〜4a H-1）
    expect(jdkHarness.files.find((f) => f.path === 'JqIsolate.java')?.content).toContain(
      'defineClass',
    );
  });
});
