final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        check("totals: 勇者ごとに点数を足す", () -> Main.totals(java.util.List.of(
                new Log("ユウ", "スライム", 30), new Log("ミナ", "ゴブリン", 80), new Log("ユウ", "ゴースト", 60),
                new Log("ミナ", "スライム", 50))).toString(),
                "{ミナ=130, ユウ=90}");
        check("totals: 名前の順に並ぶ Map（TreeMap）を返す", () -> Main.totals(java.util.List.of(
                new Log("ユウ", "スライム", 30), new Log("ケン", "ゴブリン", 20))) instanceof java.util.TreeMap,
                true);
        check("totals: 0点の記録しか無い勇者は入れない", () -> Main.totals(java.util.List.of(
                new Log("ケン", "コウモリ", 0), new Log("ユウ", "スライム", 40), new Log("ケン", "スライム", 0)))
                .toString(),
                "{ユウ=40}");
        check("totals: 0点の記録は、ほかの記録の合計に影響しない", () -> Main.totals(java.util.List.of(
                new Log("ミナ", "コウモリ", 0), new Log("ミナ", "スライム", 70))).toString(),
                "{ミナ=70}");
        check("totals: 空の List なら空の Map", () -> Main.totals(java.util.List.of()).toString(), "{}");
    }
}
