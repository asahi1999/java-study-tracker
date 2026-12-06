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
  it('CRLF と LF が混ざった出力・CR だけの改行も読む（Windows）', () => {
    const lines = partial.split('\n');
    const mixed = lines
      .map((l, i) => l + (i % 3 === 0 ? '\r\n' : i % 3 === 1 ? '\n' : '\r'))
      .join('');
    expect(readCheckOutput(mixed, p02)).toMatchObject({
      kind: 'result',
      passed: 1,
      stages: [{ ok: true }, { ok: false }, { ok: false }],
    });
  });

  it('JQ-COMPILE にパスが付いていても、ファイル名だけにする（Windows のパス）', () => {
    const text = [
      'JQ-CHECK 2 p02 rev1 content x',
      "JQ-COMPILE C:\\Users\\learner\\java-quest\\ch02\\Room.java:12: ';' expected",
      'クリアコード: なし',
    ].join('\r\n');
    expect(readCheckOutput(text, p02)).toEqual({
      kind: 'compile-error',
      errors: [{ file: 'Room.java', line: 12, message: "';' expected" }],
    });
  });
});

// ./mvnw test のコンパイルエラー（Maven 3.10.2・maven-compiler-plugin 3.16.0・JDK 25 で、わざと壊したコードから取った形。
// パスは見本に置き換えた）
const p09 = { id: 'p09', rev: 1, stageCount: 6, maven: true };
const BASE = '/home/learner/java-quest/ch09/dungeon-web';
const mavenSemicolon = [
  '[INFO] --- compiler:3.16.0:compile (default-compile) @ dungeon-web ---',
  '[INFO] Recompiling the module because of changed source code.',
  '[INFO] Compiling 8 source files with javac [debug parameters release 25] to target/classes',
  '[INFO] -------------------------------------------------------------',
  '[ERROR] COMPILATION ERROR : ',
  '[INFO] -------------------------------------------------------------',
  `[ERROR] ${BASE}/src/main/java/com/example/dungeon/Hero.java:[5,22] ';'がありません`,
  '[INFO] 1 error',
  '[INFO] -------------------------------------------------------------',
  '[INFO] ------------------------------------------------------------------------',
  '[ERROR] BUILD FAILURE',
  '[INFO] ------------------------------------------------------------------------',
  '[ERROR] Failed to execute goal org.apache.maven.plugins:maven-compiler-plugin:3.16.0:compile (default-compile) on project dungeon-web: Compilation failure',
  `[ERROR] ${BASE}/src/main/java/com/example/dungeon/Hero.java:[5,22] ';'がありません`,
  '[ERROR] -> [Help 1]',
  '[ERROR] ',
  '[ERROR] To see the full stack trace of the errors, re-run Maven with the -e switch.',
].join('\n');
const mavenSymbols = [
  '[ERROR] COMPILATION ERROR : ',
  '[INFO] -------------------------------------------------------------',
  `[ERROR] ${BASE}/src/main/java/com/example/dungeon/Hero.java:[5,16] cannot find symbol`,
  '  symbol:   variable hpp',
  '  location: class com.example.dungeon.Hero',
  `[ERROR] ${BASE}/src/main/java/com/example/dungeon/Hero.java:[7,25] cannot find symbol`,
  '  symbol:   variable nam',
  '  location: class com.example.dungeon.Hero',
  '[INFO] 2 errors ',
  '[ERROR] Failed to execute goal org.apache.maven.plugins:maven-compiler-plugin:3.16.0:compile (default-compile) on project dungeon-web: Compilation failure: Compilation failure: ',
  `[ERROR] ${BASE}/src/main/java/com/example/dungeon/Hero.java:[5,16] cannot find symbol`,
  '[ERROR]   symbol:   variable hpp',
  '[ERROR]   location: class com.example.dungeon.Hero',
  `[ERROR] ${BASE}/src/main/java/com/example/dungeon/Hero.java:[7,25] cannot find symbol`,
  '[ERROR]   symbol:   variable nam',
  '[ERROR]   location: class com.example.dungeon.Hero',
  '[ERROR] -> [Help 1]',
].join('\n');

describe('readCheckOutput（Maven のコンパイルエラー。p09）', () => {
  it('同じエラーを2回出すので1つにする', () => {
    expect(readCheckOutput(mavenSemicolon, p09)).toEqual({
      kind: 'compile-error',
      errors: [{ file: 'Hero.java', line: 5, message: "';'がありません" }],
    });
  });

  it('複数のエラー（2行目からの説明は読まない）', () => {
    expect(readCheckOutput(mavenSymbols, p09)).toEqual({
      kind: 'compile-error',
      errors: [
        { file: 'Hero.java', line: 5, message: 'cannot find symbol' },
        { file: 'Hero.java', line: 7, message: 'cannot find symbol' },
      ],
    });
  });

  it('テストのコンパイル（testCompile）のエラー', () => {
    const text = [
      '[ERROR] COMPILATION ERROR : ',
      `[ERROR] ${BASE}/src/test/java/com/example/dungeon/ScoreServiceTest.java:[11,27] ';'がありません`,
      '[ERROR] Failed to execute goal org.apache.maven.plugins:maven-compiler-plugin:3.16.0:testCompile (default-testCompile) on project dungeon-web: Compilation failure',
      `[ERROR] ${BASE}/src/test/java/com/example/dungeon/ScoreServiceTest.java:[11,27] ';'がありません`,
    ].join('\n');
    expect(readCheckOutput(text, p09)).toEqual({
      kind: 'compile-error',
      errors: [{ file: 'ScoreServiceTest.java', line: 11, message: "';'がありません" }],
    });
  });

  it('Windows のパス（C:\\… と /D:/…）と CRLF', () => {
    for (const base of [
      'C:\\Users\\Java Learner\\java-quest\\ch09\\dungeon-web\\src\\main\\java\\com\\example\\dungeon',
      '/D:/My Files/java-quest/ch09/dungeon-web/src/main/java/com/example/dungeon',
    ]) {
      const sep = base.includes('\\') ? '\\' : '/';
      const text = mavenSemicolon
        .replaceAll(`${BASE}/src/main/java/com/example/dungeon/`, base + sep)
        .replace(/\n/g, '\r\n');
      expect(readCheckOutput(text, p09)).toEqual({
        kind: 'compile-error',
        errors: [{ file: 'Hero.java', line: 5, message: "';'がありません" }],
      });
    }
  });

  it('端末の色（ANSI のエスケープ）が付いていても読む', () => {
    const colored = mavenSemicolon.replaceAll('[ERROR]', '[\u001b[31;1mERROR\u001b[0m]');
    expect(readCheckOutput(colored, p09)).toMatchObject({
      kind: 'compile-error',
      errors: [{ file: 'Hero.java', line: 5 }],
    });
  });

  it('Spring Boot でない課題では Maven の形を読まない', () => {
    expect(readCheckOutput(mavenSemicolon, { ...p09, maven: false }).kind).toBe('nothing');
  });

  it('判定の結果（JQ-CHECK）が出ていれば、そちらを読む', () => {
    const text = [
      '[INFO] Running com.example.dungeon.JqStagesTest',
      'JQ-CHECK 2 p09 rev1 content x',
      '[1/6] 起動と /api/hello .............. PASS',
      '[2/6] 勇者 .............. FAIL',
      `クリアコード: ${clearCode('p09', 1, 6, 1)}`,
      '[INFO] BUILD SUCCESS',
    ].join('\r\n');
    expect(readCheckOutput(text, p09)).toMatchObject({ kind: 'result', passed: 1, total: 6 });
  });
});
