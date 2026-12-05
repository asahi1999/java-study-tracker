final class JqProblemTests extends JqTests {
    static String ranked(java.util.List<Log> logs) {
        Main.sortRanking(logs);
        return logs.stream().map(l -> l.score() + l.hero()).toList().toString();
    }

    @Override
    void run(int stage) {
        check("sortRanking: 点数の大きい順", () -> ranked(new java.util.ArrayList<>(java.util.List.of(
                new Log("ユウ", "スライム", 30), new Log("ミナ", "ゴブリン", 80), new Log("ケン", "コウモリ", 60)))),
                "[80ミナ, 60ケン, 30ユウ]");
        check("sortRanking: 同じ点数なら名前の順", () -> ranked(new java.util.ArrayList<>(java.util.List.of(
                new Log("ユウ", "スライム", 50), new Log("ケン", "ゴブリン", 50), new Log("ミナ", "ゴースト", 90),
                new Log("ミナ", "コウモリ", 50)))),
                "[90ミナ, 50ケン, 50ミナ, 50ユウ]");
        check("sortRanking: 名前の順は点数の中だけ", () -> ranked(new java.util.ArrayList<>(java.util.List.of(
                new Log("ケン", "スライム", 20), new Log("ユウ", "ゴブリン", 70)))),
                "[70ユウ, 20ケン]");
        check("sortRanking: 空の List", () -> ranked(new java.util.ArrayList<>()), "[]");
    }
}
