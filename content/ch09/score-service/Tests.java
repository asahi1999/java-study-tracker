final class JqProblemTests extends JqTests {
    static ScoreService service(Score... scores) {
        ScoreService s = new ScoreService();
        for (Score score : scores) s.add(score);
        return s;
    }

    static String names(java.util.List<Score> scores) {
        return scores.stream().map(s -> s.name() + s.steps()).toList().toString();
    }

    @Override
    void run(int stage) {
        check("top3: 歩数の少ない順に3件", () -> names(service(
                new Score("ユウ", 40), new Score("ミナ", 25), new Score("リク", 12),
                new Score("ケン", 30), new Score("サラ", 50)).top3()),
                "[リク12, ミナ25, ケン30]");
        check("top3: 同じ歩数なら、先に登録した順", () -> names(service(
                new Score("ジン", 20), new Score("サラ", 9), new Score("ケン", 20),
                new Score("ミナ", 20)).top3()),
                "[サラ9, ジン20, ケン20]");
        check("top3: 記録が2件なら2件", () -> names(service(
                new Score("ユウ", 18), new Score("ミナ", 7)).top3()),
                "[ミナ7, ユウ18]");
        check("top3 を呼んでも、all は登録した順のまま", () -> {
            ScoreService s = service(new Score("ユウ", 40), new Score("ミナ", 25), new Score("リク", 12));
            s.top3();
            return names(s.all());
        }, "[ユウ40, ミナ25, リク12]");
    }
}
