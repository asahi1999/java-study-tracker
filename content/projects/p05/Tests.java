// p05 の段階ごとのテスト。Slime・Chaser の next と、Lair.play の出力を確かめる
final class JqProblemTests extends JqTests {
    // 壁の無い広間
    static final String[] OPEN = {"#######", "#.....#", "#.....#", "#.....#", "#######"};
    // 真ん中の上に壁のある部屋
    static final String[] WALLED = {"#######", "#..#..#", "#..#..#", "#.....#", "#######"};

    static String text(String... lines) {
        return String.join("\n", lines) + "\n";
    }

    @Override
    void run(int stage) {
        switch (stage) {
            case 1 -> {
                check("Slime の toString", () -> new Slime(new Pos(2, 1)).toString(), "スライム S (2, 1)");
                check("next: 勇者が右 (5, 1) にいても、(2, 1) のまま",
                        () -> new Slime(new Pos(2, 1)).next(new Pos(5, 1), JqData.map(OPEN)), new Pos(2, 1));
                check("next: 勇者が下 (4, 3) にいても、(4, 1) のまま",
                        () -> new Slime(new Pos(4, 1)).next(new Pos(4, 3), JqData.map(OPEN)), new Pos(4, 1));
                check("Enemy の変数に入れて move を2回（toString）", () -> {
                    Enemy e = new Slime(new Pos(3, 2));
                    e.move(new Pos(1, 1), JqData.map(OPEN));
                    e.move(new Pos(1, 1), JqData.map(OPEN));
                    return e.toString();
                }, "スライム S (3, 2)");
            }
            case 2 -> {
                check("Chaser の toString", () -> new Chaser(new Pos(1, 1)).toString(), "チェイサー C (1, 1)");
                check("next: (1, 1) から、右の勇者 (5, 1) へ → (2, 1)",
                        () -> new Chaser(new Pos(1, 1)).next(new Pos(5, 1), JqData.map(OPEN)), new Pos(2, 1));
                check("next: (4, 1) から、左下の勇者 (1, 3) へ → 先に x で (3, 1)",
                        () -> new Chaser(new Pos(4, 1)).next(new Pos(1, 3), JqData.map(OPEN)), new Pos(3, 1));
                check("next: (2, 1) から、真下の勇者 (2, 3) へ → x がそろっているので y で (2, 2)",
                        () -> new Chaser(new Pos(2, 1)).next(new Pos(2, 3), JqData.map(OPEN)), new Pos(2, 2));
                check("next: (4, 3) から、真上の勇者 (4, 1) へ → (4, 2)",
                        () -> new Chaser(new Pos(4, 3)).next(new Pos(4, 1), JqData.map(OPEN)), new Pos(4, 2));
                check("next: (2, 1) から勇者 (5, 3) へ。右 (3, 1) は壁なので y で (2, 2)",
                        () -> new Chaser(new Pos(2, 1)).next(new Pos(5, 3), JqData.map(WALLED)), new Pos(2, 2));
                check("next: (2, 1) から勇者 (5, 1) へ。右 (3, 1) は壁で、y はそろっている → (2, 1) のまま",
                        () -> new Chaser(new Pos(2, 1)).next(new Pos(5, 1), JqData.map(WALLED)), new Pos(2, 1));
                check("next: 勇者と同じマス (3, 2) → (3, 2) のまま",
                        () -> new Chaser(new Pos(3, 2)).next(new Pos(3, 2), JqData.map(OPEN)), new Pos(3, 2));
                check("壁のある部屋で、(1, 1) から勇者 (5, 3) へ move を4回（toString）", () -> {
                    Enemy e = new Chaser(new Pos(1, 1));
                    char[][] map = JqData.map(WALLED);
                    for (int i = 0; i < 4; i++) e.move(new Pos(5, 3), map);
                    return e.toString();
                }, "チェイサー C (3, 3)");
            }
            case 3 -> {
                checkOutput("play: 広間で、勇者 (1, 3)・スライム (5, 1)・チェイサー (5, 3)、3ターン", "",
                        () -> Lair.play(JqData.map(OPEN), new Pos(1, 3),
                                new Enemy[] {new Slime(new Pos(5, 1)), new Chaser(new Pos(5, 3))}, 3),
                        text("#######", "#....S#", "#.....#", "#@C...#", "#######",
                                "スライム S (5, 1)", "チェイサー C (2, 3)"));
                checkOutput("play: 広間で、勇者 (3, 2)・コウモリ (1, 1)・スライム (5, 3)、0ターン（置くだけ）", "",
                        () -> Lair.play(JqData.map(OPEN), new Pos(3, 2),
                                new Enemy[] {new Bat(new Pos(1, 1), "RR"), new Slime(new Pos(5, 3))}, 0),
                        text("#######", "#B....#", "#..@..#", "#....S#", "#######",
                                "コウモリ B (1, 1)", "スライム S (5, 3)"));
                checkOutput("play: 壁のある部屋で、勇者 (1, 3)・コウモリ (4, 1) RRLL・チェイサー (5, 2)、6ターン", "",
                        () -> Lair.play(JqData.map(WALLED), new Pos(1, 3),
                                new Enemy[] {new Bat(new Pos(4, 1), "RRLL"), new Chaser(new Pos(5, 2))}, 6),
                        text("#######", "#..#.B#", "#..#..#", "#C....#", "#######",
                                "コウモリ B (5, 1)", "チェイサー C (1, 3)"));
            }
            default -> { }
        }
    }
}
