final class JqProblemTests extends JqTests {
    static String names(java.util.List<Log> logs) {
        return logs.stream().map(l -> l.score() + l.hero()).toList().toString();
    }

    @Override
    void run(int stage) {
        check("top3: 点数の大きい順に3件", () -> names(Main.top3(java.util.List.of(
                new Log("ユウ", "スライム", 30), new Log("ミナ", "ゴブリン", 80), new Log("ケン", "コウモリ", 60),
                new Log("ユウ", "ゴースト", 90), new Log("ミナ", "スライム", 20)))),
                "[90ユウ, 80ミナ, 60ケン]");
        check("top3: 同じ点数なら名前の順", () -> names(Main.top3(java.util.List.of(
                new Log("ユウ", "スライム", 50), new Log("ミナ", "ゴブリン", 50), new Log("ケン", "コウモリ", 50),
                new Log("ミナ", "ゴースト", 70)))),
                "[70ミナ, 50ケン, 50ミナ]");
        check("top3: 記録が2件なら2件", () -> names(Main.top3(java.util.List.of(
                new Log("ケン", "スライム", 10), new Log("ユウ", "ゴブリン", 40)))),
                "[40ユウ, 10ケン]");
        check("top3: 渡した List は並べかえない", () -> {
            java.util.List<Log> logs = new java.util.ArrayList<>(java.util.List.of(
                    new Log("ケン", "スライム", 10), new Log("ユウ", "ゴブリン", 40), new Log("ミナ", "コウモリ", 30)));
            Main.top3(logs);
            return names(logs);
        }, "[10ケン, 40ユウ, 30ミナ]");
    }
}
