import { describe, expect, it } from 'vitest';

import { findProhibited, PROHIBITED_RULES } from './prohibited.ts';

const ids = (src: string, caseCount?: number) =>
  findProhibited(src, { caseCount }).map((h) => h.id);

describe('findProhibited（02-requirements.md 8-3）', () => {
  it.each([
    ['hash-order', 'var m = new HashMap<String, Integer>();'],
    ['hash-order', 'var s = Set.of(1, 2);'],
    ['random', 'int r = new Random(1).nextInt(6);'],
    ['random', 'double d = Math.random();'],
    [
      'exception-message',
      'try { f(); } catch (Exception e) { System.out.println(e.getMessage()); }',
    ],
    ['exception-message', 'try { f(); } catch (RuntimeException ex) { System.out.println(ex); }'],
    ['format-exponent', 'System.out.printf("%.3e%n", 1.0);'],
    ['files', 'String s = Files.readString(Path.of("a.txt"));'],
    ['system-in', 'int c = System.in.read();'],
    ['current-time', 'long t = System.currentTimeMillis();'],
    ['current-time', 'var d = LocalDate.now();'],
    ['environment', 'String v = System.getProperty("java.version");'],
    ['hash-code', 'System.out.println(hero.hashCode());'],
    ['thread-exit', 'Thread.sleep(100);'],
    ['thread-exit', 'System.exit(0);'],
    ['io-class', 'IO.println("hi");'],
    ['remove-in-foreach', 'for (String s : list) { list.remove(s); }'],
    ['unused-cast', 'Object o = "a";\nInteger x = (Integer) o;'],
    ['octal-escape', 'String s = "\\036@@";'],
    ['octal-escape', "char c = '\\0';"],
    ['tiny-double', 'System.out.println(Double.MIN_VALUE);'],
    ['tiny-double', 'double d = 1e-310;'],
  ])('%s: %s', (id, line) => {
    expect(ids(`void main() {\n    ${line}\n}\n`)).toContain(id);
  });

  it('static なフィールドは、ケースが2つ以上のときだけ', () => {
    const src = 'static Scanner sc = new Scanner(System.in);\nvoid main() {}\n';
    expect(ids(src, 1)).not.toContain('static-state');
    expect(ids(src, 2)).toContain('static-state');
    expect(ids('static final int MAX = 3;\nvoid main() {}\n', 2)).not.toContain('static-state');
  });

  it('当たってはいけないもの', () => {
    const src = [
      'void main() {',
      '    // HashMap は使わない。Random もコメントなら良い',
      '    var m = new LinkedHashMap<String, Integer>();',
      '    var t = new TreeMap<String, Integer>();',
      '    String s = "HashMap と System.exit と %d と \\\\0";',
      '    Scanner sc = new Scanner(System.in);',
      '    int n = sc.nextInt();',
      '    Integer x = (Integer) (Object) n;',
      '    System.out.println(x + 1);',
      '    System.out.printf("%.2f %d%n", 1.5, 2);',
      '    double d = 1e-5;',
      "    char tab = '\\t';",
      '    System.out.println(List.of(1, 2));',
      '}',
    ].join('\n');
    expect(findProhibited(src, { caseCount: 2 })).toEqual([]);
  });

  it('行の番号と、画面に出す理由を返す（同じ規則は最初の1か所だけ）', () => {
    const hits = findProhibited(
      'void main() {\n  var a = new HashMap<>();\n  var b = new HashSet<>();\n}',
    );
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ id: 'hash-order', line: 2 });
    expect(hits[0].label).toMatch(/HashMap/);
  });

  it('Unicode エスケープで書いても見つける', () => {
    expect(ids('void main() {\n    System.\\u0065xit(0);\n}')).toContain('thread-exit');
  });

  it('規則の ID は重ならない', () => {
    const all = PROHIBITED_RULES.map((r) => r.id);
    expect(new Set(all).size).toBe(all.length);
  });
});
