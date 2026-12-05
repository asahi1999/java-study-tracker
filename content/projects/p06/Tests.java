// p06 の段階ごとのテスト。Explore のメソッドを、いろいろな持ち物・出会いで呼ぶ
final class JqProblemTests extends JqTests {
    static java.util.List<String> bagOf(String... items) {
        return new java.util.ArrayList<>(java.util.List.of(items));
    }

    static java.util.Map<String, Integer> treeOf(String[] keys, int[] values) {
        java.util.Map<String, Integer> m = new java.util.TreeMap<>();
        for (int i = 0; i < keys.length; i++) m.put(keys[i], values[i]);
        return m;
    }

    @Override
    void run(int stage) {
        switch (stage) {
            case 1 -> {
                check("pick: 空の持ち物で薬を拾うと true", () -> Explore.pick(bagOf(), "薬"), true);
                check("pick: 拾った物は最後に入る", () -> {
                    java.util.List<String> bag = bagOf("薬", "金貨");
                    Explore.pick(bag, "剣");
                    return bag.toString();
                }, "[薬, 金貨, 剣]");
                check("pick: 4個持っていれば、5個目は拾える", () -> {
                    java.util.List<String> bag = bagOf("薬", "金貨", "剣", "鍵");
                    boolean ok = Explore.pick(bag, "盾");
                    return ok + " " + bag;
                }, "true [薬, 金貨, 剣, 鍵, 盾]");
                check("pick: 5個持っていれば拾えず false（持ち物は5個のまま）", () -> {
                    java.util.List<String> bag = bagOf("薬", "金貨", "剣", "鍵", "盾");
                    boolean ok = Explore.pick(bag, "薬");
                    return ok + " " + bag;
                }, "false [薬, 金貨, 剣, 鍵, 盾]");
                check("use: 持っている物を使うと true", () -> Explore.use(bagOf("薬", "剣"), "剣"), true);
                check("use: 同じ物が2つあれば、前の1つだけ消える", () -> {
                    java.util.List<String> bag = bagOf("金貨", "薬", "剣", "薬");
                    Explore.use(bag, "薬");
                    return bag.toString();
                }, "[金貨, 剣, 薬]");
                check("use: 持っていない物は false（持ち物は変わらない）", () -> {
                    java.util.List<String> bag = bagOf("金貨", "剣");
                    boolean ok = Explore.use(bag, "薬");
                    return ok + " " + bag;
                }, "false [金貨, 剣]");
            }
            case 2 -> {
                check("countKinds: [薬, 金貨, 薬] は {薬=2, 金貨=1}",
                        () -> Explore.countKinds(bagOf("薬", "金貨", "薬")).toString(), "{薬=2, 金貨=1}");
                check("countKinds: 名前の順に並ぶ（TreeMap）",
                        () -> Explore.countKinds(bagOf("鍵", "金貨", "剣", "鍵", "金貨", "鍵")).toString(),
                        "{剣=1, 金貨=2, 鍵=3}");
                check("countKinds: 空の持ち物なら {}", () -> Explore.countKinds(bagOf()).toString(), "{}");
                check("countKinds: 持ち物そのものは変えない", () -> {
                    java.util.List<String> bag = bagOf("薬", "剣", "薬");
                    Explore.countKinds(bag);
                    return bag.toString();
                }, "[薬, 剣, 薬]");
                check("mostKind: {剣=1, 薬=3, 金貨=2} なら 薬",
                        () -> Explore.mostKind(treeOf(new String[] { "剣", "薬", "金貨" }, new int[] { 1, 3, 2 })),
                        "薬");
                check("mostKind: いちばん多いのが最後でも見つける",
                        () -> Explore.mostKind(treeOf(new String[] { "剣", "薬", "鍵" }, new int[] { 1, 2, 4 })),
                        "鍵");
                check("mostKind: 同じ数なら、名前の順で先のほう（{剣=2, 薬=2} なら 剣）",
                        () -> Explore.mostKind(treeOf(new String[] { "剣", "薬" }, new int[] { 2, 2 })), "剣");
                check("mostKind: 空なら なし", () -> Explore.mostKind(new java.util.TreeMap<>()), "なし");
            }
            case 3 -> {
                check("dexOf: 同じ魔物は1つにして、名前の順",
                        () -> Explore.dexOf(bagOf("スライム", "コウモリ", "スライム")).toString(), "[コウモリ, スライム]");
                check("dexOf: 1回も出会っていなければ []", () -> Explore.dexOf(bagOf()).toString(), "[]");
                check("dexOf: 出会った List そのものは変えない", () -> {
                    java.util.List<String> met = bagOf("ゴブリン", "ゴブリン");
                    Explore.dexOf(met);
                    return met.toString();
                }, "[ゴブリン, ゴブリン]");
                checkOutput("showDex: 4種のうち2種を見つけた", "",
                        () -> Explore.showDex(new java.util.TreeSet<>(java.util.List.of("コウモリ", "スライム")),
                                java.util.List.of("スライム", "コウモリ", "ゴブリン", "ゴースト")),
                        "== 魔物図鑑 2/4 ==\nNo.1 スライム\nNo.2 コウモリ\nNo.3 ???\nNo.4 ???\n");
                checkOutput("showDex: まだ1種も見つけていない", "",
                        () -> Explore.showDex(new java.util.TreeSet<>(),
                                java.util.List.of("スライム", "コウモリ", "ゴブリン")),
                        "== 魔物図鑑 0/3 ==\nNo.1 ???\nNo.2 ???\nNo.3 ???\n");
                checkOutput("showDex: 全部見つけた", "",
                        () -> Explore.showDex(new java.util.TreeSet<>(java.util.List.of("ゴースト", "ゴブリン")),
                                java.util.List.of("ゴブリン", "ゴースト")),
                        "== 魔物図鑑 2/2 ==\nNo.1 ゴブリン\nNo.2 ゴースト\n");
                checkOutput("main: 冒険の画面まるごと（main は直さない）", "", () -> Explore.main(new String[0]),
                        "拾った: 薬\n" +
                        "出会った: スライム\n" +
                        "拾った: 金貨\n" +
                        "拾った: 剣\n" +
                        "出会った: コウモリ\n" +
                        "拾った: 薬\n" +
                        "使った: 薬\n" +
                        "出会った: スライム\n" +
                        "拾った: 金貨\n" +
                        "拾った: 鍵\n" +
                        "いっぱいで拾えない: 盾\n" +
                        "持っていない: 毒消し\n" +
                        "== 持ち物 5/5 ==\n" +
                        "1. 金貨\n" +
                        "2. 剣\n" +
                        "3. 薬\n" +
                        "4. 金貨\n" +
                        "5. 鍵\n" +
                        "== 種類ごとの数 ==\n" +
                        "剣 x1\n" +
                        "薬 x1\n" +
                        "金貨 x2\n" +
                        "鍵 x1\n" +
                        "いちばん多い: 金貨\n" +
                        "== 魔物図鑑 2/4 ==\n" +
                        "No.1 スライム\n" +
                        "No.2 コウモリ\n" +
                        "No.3 ???\n" +
                        "No.4 ???\n");
            }
            default -> { }
        }
    }
}
