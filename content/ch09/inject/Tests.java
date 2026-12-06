final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        check("2つの Controller に同じ Service を渡すと、記録も同じ", () -> {
            ScoreService s = new ScoreService();
            ScoreController a = new ScoreController(s);
            ScoreController b = new ScoreController(s);
            a.post("ユウ", 40);
            b.post("ミナ", 25);
            return a.ranking();
        }, java.util.List.of("ミナ 25歩", "ユウ 40歩"));
        check("渡した Service に記録が入る", () -> {
            ScoreService s = new ScoreService();
            new ScoreController(s).post("ケン", 9);
            return s.all().size();
        }, 1);
        check("別の Service を渡せば、記録も別", () -> {
            ScoreController a = new ScoreController(new ScoreService());
            ScoreController b = new ScoreController(new ScoreService());
            a.post("サラ", 30);
            return b.ranking().size();
        }, 0);
    }
}
