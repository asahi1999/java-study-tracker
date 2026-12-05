// p08 の段階ごとのテスト。Ranking のメソッドを、いろいろな記録で呼ぶ
final class JqProblemTests extends JqTests {
    static Log log(String hero, String monster, int score) {
        return new Log(hero, monster, score);
    }

    /** 記録の List を「勇者 点数点」の並びにして比べやすくする */
    static String names(java.util.List<Log> logs) {
        return logs.stream().map(l -> l.hero() + " " + l.score() + "点").toList().toString();
    }

    static java.util.List<Log> sample() {
        return java.util.List.of(log("ユウ", "スライム", 30), log("ミナ", "ゴブリン", 80), log("ケン", "コウモリ", 60),
                log("ユウ", "ゴースト", 90), log("ミナ", "スライム", 20));
    }

    @Override
    void run(int stage) {
        switch (stage) {
            case 1 -> {
                check("parse: \"ユウ,スライム,30\" は Log(ユウ, スライム, 30)", () -> Ranking.parse("ユウ,スライム,30"),
                        log("ユウ", "スライム", 30));
                check("parse: \"ミナ,ドラゴン,150\"（点数は数にする）", () -> Ranking.parse("ミナ,ドラゴン,150"),
                        log("ミナ", "ドラゴン", 150));
                check("parseAll: 空の行は飛ばし、順番はそのまま", () -> Ranking.parseAll(java.util.List.of(
                        "ユウ,スライム,30", "", "ミナ,ゴブリン,80", "", "ケン,コウモリ,60")),
                        java.util.List.of(log("ユウ", "スライム", 30), log("ミナ", "ゴブリン", 80),
                                log("ケン", "コウモリ", 60)));
                check("parseAll: 空の行しか無ければ、空の List",
                        () -> Ranking.parseAll(java.util.List.of("", "")).size(), 0);
            }
            case 2 -> {
                check("top: 点数の大きい順に3件", () -> names(Ranking.top(sample(), 3)), "[ユウ 90点, ミナ 80点, ケン 60点]");
                check("top: n が 2 なら2件", () -> names(Ranking.top(sample(), 2)), "[ユウ 90点, ミナ 80点]");
                check("top: 同じ点数なら勇者の名前の順", () -> names(Ranking.top(java.util.List.of(
                        log("ユウ", "スライム", 50), log("ミナ", "ゴブリン", 50), log("ケン", "コウモリ", 50),
                        log("ミナ", "ゴースト", 70)), 3)), "[ミナ 70点, ケン 50点, ミナ 50点]");
                check("top: 記録が n 件より少なければ、あるだけ", () -> names(Ranking.top(java.util.List.of(
                        log("ケン", "スライム", 10), log("ユウ", "ゴブリン", 40)), 3)), "[ユウ 40点, ケン 10点]");
                check("top: 渡した List は並べかえない", () -> {
                    java.util.List<Log> logs = new java.util.ArrayList<>(java.util.List.of(
                            log("ケン", "スライム", 10), log("ユウ", "ゴブリン", 40), log("ミナ", "コウモリ", 30)));
                    Ranking.top(logs, 3);
                    return names(logs);
                }, "[ケン 10点, ユウ 40点, ミナ 30点]");
                check("best: ミナのいちばん大きい記録", () -> Ranking.best(sample(), "ミナ"),
                        java.util.Optional.of(log("ミナ", "ゴブリン", 80)));
                check("best: ほかの勇者の記録は見ない（ケンは60点）", () -> Ranking.best(sample(), "ケン"),
                        java.util.Optional.of(log("ケン", "コウモリ", 60)));
                check("best: 記録の無い勇者は空の Optional", () -> Ranking.best(sample(), "ソラ"),
                        java.util.Optional.empty());
            }
            case 3 -> {
                check("totalsByMonster: 魔物ごとに点数を足す", () -> Ranking.totalsByMonster(sample()).toString(),
                        "{コウモリ=60, ゴブリン=80, ゴースト=90, スライム=50}");
                check("totalsByMonster: 魔物の名前の順に並ぶ Map（TreeMap）を返す",
                        () -> Ranking.totalsByMonster(sample()) instanceof java.util.TreeMap, true);
                check("chart: いちばん大きい合計の棒は = 20個",
                        () -> Ranking.chart(new java.util.TreeMap<>(java.util.Map.of("スライム", 120))),
                        java.util.List.of("スライム ==================== 120"));
                check("chart: 半分の合計なら = 10個、4分の1なら 5個",
                        () -> Ranking.chart(new java.util.TreeMap<>(java.util.Map.of(
                                "コウモリ", 30, "ゴブリン", 60, "スライム", 120))),
                        java.util.List.of("コウモリ ===== 30", "ゴブリン ========== 60",
                                "スライム ==================== 120"));
                check("chart: 割り切れないときは切り捨て（130 のうち 90 は 13個）",
                        () -> Ranking.chart(new java.util.TreeMap<>(java.util.Map.of("ゴースト", 90, "コウモリ", 130))),
                        java.util.List.of("コウモリ ==================== 130", "ゴースト ============= 90"));
                checkOutput("main: 冒険の記録の画面まるごと（main は直さない）", "", () -> Ranking.main(new String[0]),
                        "== 冒険の記録 9件 ==\n" +
                        "== ランキング ==\n" +
                        "1位 ミナ 150点 ドラゴン\n" +
                        "2位 アサヒ 90点 ゴースト\n" +
                        "3位 ミナ 80点 ゴブリン\n" +
                        "== 勇者ごとの最高記録 ==\n" +
                        "アサヒ: 90点 ゴースト\n" +
                        "ミナ: 150点 ドラゴン\n" +
                        "ケン: 60点 コウモリ\n" +
                        "ソラ: 記録なし\n" +
                        "== 魔物ごとの点数 ==\n" +
                        "コウモリ ================= 130\n" +
                        "ゴブリン ============== 110\n" +
                        "ゴースト ============ 90\n" +
                        "スライム ========== 80\n" +
                        "ドラゴン ==================== 150\n");
            }
            default -> { }
        }
    }
}
