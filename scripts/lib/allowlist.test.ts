import { describe, expect, it } from 'vitest';

import { allowFor, findNotAllowed } from './allowlist.ts';

const CH0 = { keywords: ['void'], apis: ['System.out.println', 'System.out.print'] };
const tokens = (src: string, allow = CH0, extraNames: string[] = []) =>
  findNotAllowed(src, { allow, extraNames }).map((h) => h.token);

describe('findNotAllowed（設計書 6-10）', () => {
  it('第0章: println だけなら何も出さない。コメントと文字列の中は見ない', () => {
    expect(
      tokens('void main() {\n    // int x = 1;\n    System.out.println("int HashMap");\n}\n'),
    ).toEqual([]);
  });

  it('キーワード・static の連なり・インスタンスのメソッド・型の名前', () => {
    const src = [
      'void main() {',
      '    int x = 1;',
      '    String s = "a".repeat(2);',
      '    System.out.printf("%d", Math.max(1, 2));',
      '}',
    ].join('\n');
    expect(tokens(src).sort()).toEqual(
      ['int', 'String', '.repeat()', 'System.out.printf', 'Math.max', 'Math'].sort(),
    );
  });

  it('記号: switch の -> とラムダ、三項演算子、配列、拡張 for、型引数、::', () => {
    const src = [
      'void main() {',
      '    switch (x) { case 1 -> f(); default -> g(); }',
      '    list.forEach(v -> f(v));',
      '    y = x > 0 ? 1 : 2;',
      '    for (var a : arr) {}',
      '    List<String> l = null;',
      '    list.forEach(System.out::println);',
      '    int[][] g = new int[2][3];',
      '}',
    ].join('\n');
    const got = tokens(src);
    for (const t of ['->', 'lambda', '?:', 'for-each', '<>', '::', '[]', '[][]'])
      expect(got, t).toContain(t);
  });

  it('自分で宣言した名前と、配るファイルの名前はいつでも使える', () => {
    const allow = allowFor(
      [
        { number: 0, allow: CH0 },
        { number: 3, allow: { keywords: ['int', 'return', 'record', 'new'], apis: [] } },
      ],
      3,
    );
    const src =
      'record Pos(int x, int y) {}\nint twice(int n) {\n    return n * 2;\n}\nvoid main() {\n    Pos p = new Pos(1, 2);\n    System.out.println(twice(p.x()) + Hero.MAX);\n    Hero h = new Hero();\n    h.attack();\n}\n';
    expect(tokens(src, allow, ['Hero', 'attack'])).toEqual([]);
  });

  it('積み上げ: 第N章では第0〜N章のものと allowExtra を使える', () => {
    const chapters = [
      { number: 0, allow: CH0 },
      { number: 1, allow: { keywords: ['int'], apis: ['String#repeat'] } },
      { number: 2, allow: { keywords: ['if'], apis: [] } },
    ];
    const src =
      'void main() {\n    int n = 1;\n    if (n > 0) System.out.println("#".repeat(n));\n}\n';
    expect(tokens(src, allowFor(chapters, 1))).toEqual(['if']);
    expect(tokens(src, allowFor(chapters, 2))).toEqual([]);
    expect(tokens(src, allowFor(chapters, 1, [{ api: 'if' }]))).toEqual([]);
  });

  it('パッケージ名つきの生成は、型の名前で見る', () => {
    expect(tokens('void main() {\n    var r = new java.util.Random(1);\n}\n').sort()).toEqual(
      ['Random', 'new', 'var'].sort(),
    );
  });

  it('パッケージ名つきの呼び出し・型も、型の名前で見る（コードレビュー 2〜4a M-6）', () => {
    const allow = { keywords: ['void', 'new', 'var', '<>', '[]'], apis: ['ArrayList#sort'] };
    const got = tokens(
      'void main() {\n    java.util.Arrays.sort(a);\n    var l = new java.util.ArrayList<String>();\n    java.util.List<String> x = l;\n}\n',
      allow,
    );
    expect(got).toEqual(expect.arrayContaining(['Arrays.sort', 'List', 'String']));
    expect(got).not.toContain('.sort()');
  });

  it('import static はキーワードとして数える（M-6）', () => {
    expect(tokens('import static java.lang.Math.*;\nvoid main() {\n    max(1, 2);\n}\n')).toEqual(
      expect.arrayContaining(['import', 'import static']),
    );
  });

  it('case の直後の -> だけが矢印。その後ろのラムダは lambda（M-6）', () => {
    const allow = { keywords: ['void', 'switch', 'case', '->'], apis: [] };
    expect(
      tokens('void main() {\n    switch (x) { case 1 -> run(() -> 1); }\n}\n', allow),
    ).toContain('lambda');
    expect(tokens('void main() {\n    switch (x) { case 1 -> f(); }\n}\n', allow)).not.toContain(
      'lambda',
    );
  });

  it('全部大文字の型の生成（new URI）も見る（M-6）', () => {
    expect(tokens('void main() {\n    var u = new URI("x");\n}\n')).toContain('URI');
  });

  it('import の文の中身は見ない（import だけ数える）', () => {
    expect(tokens('import java.util.HashMap;\nvoid main() {}\n')).toEqual(['import']);
  });

  it('最初に出てきた行を返す', () => {
    expect(findNotAllowed('void main() {\n\n    int x = 1;\n}\n', { allow: CH0 })).toEqual([
      { token: 'int', line: 3 },
    ]);
  });
});
