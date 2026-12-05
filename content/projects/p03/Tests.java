// p03 の段階ごとのテスト。Maze.java のメソッドを、小さなマップで呼んで確かめる
final class JqProblemTests extends JqTests {
    // 右にゴールのある1本道
    static final String[] LINE = {"#####", "#@.>#", "#####"};
    // 曲がり角のある道（ゴールは左下）
    static final String[] TURN = {"#####", "#@..#", "###.#", "#>..#", "#####"};
    // 真ん中に勇者がいる広間
    static final String[] HALL = {"#####", "#...#", "#.@.#", "#...#", "#####"};

    /** マップを1行ずつ出す（期待と実際を、行ごとに見比べられるように） */
    static void show(char[][] map) {
        for (char[] row : map) System.out.println(new String(row));
    }

    static String text(String... rows) {
        return String.join("\n", rows) + "\n";
    }

    @Override
    void run(int stage) {
        Maze m = new Maze();
        switch (stage) {
            case 1 -> {
                checkOutput("load: 3行のマップ", "", () -> show(m.load(LINE)), text(LINE));
                checkOutput("load: 5行のマップ", "", () -> show(m.load(TURN)), text(TURN));
                checkOutput("draw: 3行のマップ", "", () -> m.draw(JqData.map(LINE)), text(LINE));
                checkOutput("draw: 5行のマップ", "", () -> m.draw(JqData.map(TURN)), text(TURN));
                check("find: 勇者 @ は {x, y} = {3, 1}", () -> m.find(JqData.map("#####", "#..@#", "#####"), '@'),
                        new int[] {3, 1});
                check("find: ゴール > は {x, y} = {1, 3}", () -> m.find(JqData.map(TURN), '>'), new int[] {1, 3});
                check("find: 無い文字は {-1, -1}", () -> m.find(JqData.map(LINE), '$'), new int[] {-1, -1});
            }
            case 2 -> {
                check("canMove: 壁 # (0, 1) には入れない", () -> m.canMove(JqData.map(LINE), 0, 1), false);
                check("canMove: 床 . (2, 1) には入れる", () -> m.canMove(JqData.map(LINE), 2, 1), true);
                check("canMove: ゴール > (3, 1) には入れる", () -> m.canMove(JqData.map(LINE), 3, 1), true);
                checkOutput("step: R で右へ1歩（戻り値と、そのあとのマップ）", "", () -> {
                    char[][] map = JqData.map(LINE);
                    System.out.println(m.step(map, 'R'));
                    show(map);
                }, "true\n" + text("#####", "#.@>#", "#####"));
                checkOutput("step: U は壁なので動かない（戻り値と、そのあとのマップ）", "", () -> {
                    char[][] map = JqData.map(LINE);
                    System.out.println(m.step(map, 'U'));
                    show(map);
                }, "false\n" + text(LINE));
                checkOutput("step: 広間で U・R・D・D・L・L と6回（そのあとのマップ）", "", () -> {
                    char[][] map = JqData.map(HALL);
                    for (char c : "URDDLL".toCharArray()) m.step(map, c);
                    show(map);
                }, text("#####", "#...#", "#...#", "#@..#", "#####"));
            }
            case 3 -> {
                check("play: 1本道を RR", () -> m.play(JqData.map(LINE), "RR"), "2 歩でゴール！");
                check("play: 曲がり角の道を RRRDDLL（壁にぶつかった分は数えない）", () -> m.play(JqData.map(TURN), "RRRDDLL"),
                        "6 歩でゴール！");
                checkOutput("play: 1本道を RRLL（ゴールで止まる。戻り値と、そのあとのマップ）", "", () -> {
                    char[][] map = JqData.map(LINE);
                    System.out.println(m.play(map, "RRLL"));
                    show(map);
                }, "2 歩でゴール！\n" + text("#####", "#..@#", "#####"));
                check("play: 曲がり角の道を RRD（着かない）", () -> m.play(JqData.map(TURN), "RRD"),
                        "ゴールに着かなかった（3 歩）");
                check("play: 1本道を UU（1歩も動けない）", () -> m.play(JqData.map(LINE), "UU"),
                        "ゴールに着かなかった（0 歩）");
            }
            default -> { }
        }
    }
}
