import { describe, expect, it } from 'vitest';

import { findOutputHazards, findProhibited, PROHIBITED_RULES } from './prohibited.ts';

const ids = (src: string) => findProhibited(src).map((h) => h.id);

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
    // コードレビュー 2〜4a M-5 で足したもの
    ['format-exponent', 'System.out.printf("%g%n", 1e-4);'],
    ['format-exponent', 'String s = String.format("%a", 1.0);'],
    ['exception-message', 'try { f(); } catch (Exception e) { System.out.println(e.toString()); }'],
    ['exception-message', 'try { f(); } catch (Exception e) { String s = String.valueOf(e); }'],
    ['exception-message', 'try { f(); } catch (Exception e) { String s = e + ""; }'],
    ['exception-message', 'try { f(); } catch (Exception e) { System.out.printf("%s%n", e); }'],
    ['random', 'Collections.shuffle(list);'],
    ['random', 'double d = StrictMath.random();'],
    ['random', 'var r = new SplittableRandom(1);'],
    ['hash-order', 'var s = list.stream().collect(Collectors.toSet());'],
    ['hash-order', 'var s = Set.copyOf(list);'],
    ['hash-order', 'var m = Map.copyOf(other);'],
    ['hash-order', 'var m = new ConcurrentHashMap<String, Integer>();'],
    ['current-time', 'var d = new java.util.Date();'],
    ['remove-in-foreach', 'for (String s : this.items) { items.remove(s); }'],
    ['hash-order', 'var m = logs.stream().collect(Collectors.groupingBy(Log::hero));'],
    ['hash-order', 'var m = logs.stream().collect(Collectors.toMap(Log::hero, Log::score));'],
  ])('%s: %s', (id, line) => {
    expect(ids(`void main() {\n    ${line}\n}\n`)).toContain(id);
  });

  it('groupingBy・toMap に TreeMap・LinkedHashMap を作る式を渡していれば当たらない', () => {
    expect(
      ids(
        'void main() {\n    var a = logs.stream().collect(Collectors.groupingBy(Log::hero, TreeMap::new, Collectors.counting()));\n    var b = logs.stream().collect(Collectors.toMap(Log::hero, Log::score, Integer::sum, LinkedHashMap::new));\n    var c = logs.stream().collect(Collectors.groupingBy(Log::hero, () -> new TreeMap<>(), Collectors.toList()));\n}\n',
      ),
    ).toEqual([]);
  });

  it('static なフィールド・static な Scanner は当たらない（判定は単位ごとに状態を新しくする。H-1）', () => {
    expect(
      ids('static Scanner sc = new Scanner(System.in);\nstatic int n;\nvoid main() {}\n'),
    ).toEqual([]);
  });

  it('当たってはいけないもの', () => {
    const src = [
      'void main() {',
      '    // HashMap は使わない。Random もコメントなら良い',
      '    var m = new LinkedHashMap<String, Integer>();',
      '    var t = new TreeMap<String, Integer>();',
      '    String s = "HashMap と System.exit と %d と \\\\0";',
      '    Scanner sc = new Scanner(System.in);',
      '    var sc2 = new java.util.Scanner(System.in);',
      '    try { f(); } catch (Exception e) { System.out.println(e.getClass().getSimpleName()); }',
      '    int e = 1;',
      '    e++;',
      '    int n = sc.nextInt();',
      '    Integer x = (Integer) (Object) n;',
      '    System.out.println(x + 1);',
      '    System.out.printf("%.2f %d%n", 1.5, 2);',
      '    double d = 1e-5;',
      "    char tab = '\\t';",
      '    System.out.println(List.of(1, 2));',
      '}',
    ].join('\n');
    expect(findProhibited(src)).toEqual([]);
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

  it('出力に既定の toString（配列・オブジェクト）があれば注意（コードレビュー 2〜4a M-5）', () => {
    expect(findOutputHazards(['[I@17046283\n']).map((h) => h.id)).toEqual(['default-to-string']);
    expect(findOutputHazards(['Hero@1b6d3586\n']).map((h) => h.id)).toEqual(['default-to-string']);
    expect(findOutputHazards(['[Ljava.lang.String;@2b10cd1f\n'])).toHaveLength(1);
    expect(findOutputHazards(['[1, 2, 3]\n', 'mail@example.com\n'])).toEqual([]);
  });

  it('規則の ID は重ならない', () => {
    const all = PROHIBITED_RULES.map((r) => r.id);
    expect(new Set(all).size).toBe(all.length);
  });
});
