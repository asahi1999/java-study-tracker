// p02 の段階ごとのテスト。段階で書くファイルの main を、大きさを変えて動かす
final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        switch (stage) {
            case 1 -> {
                checkOutput("床 5×3", "5 3\n", () -> new Floor().main(), ".....\n.....\n.....\n");
                checkOutput("床 1×1", "1 1\n", () -> new Floor().main(), ".\n");
                checkOutput("床 8×2", "8 2\n", () -> new Floor().main(), "........\n........\n");
            }
            case 2 -> {
                checkOutput("部屋 5×4", "5 4\n", () -> new Walls().main(), "#####\n#...#\n#...#\n#####\n");
                checkOutput("部屋 3×3", "3 3\n", () -> new Walls().main(), "###\n#.#\n###\n");
                checkOutput("部屋 8×5", "8 5\n", () -> new Walls().main(),
                        "########\n#......#\n#......#\n#......#\n########\n");
            }
            case 3 -> {
                checkOutput("部屋 9×5（右の角には置かない）", "9 5\n", () -> new Room().main(),
                        "##*##*###\n#.......#\n#.......#\n#.......#\n####+####\n");
                checkOutput("部屋 5×4", "5 4\n", () -> new Room().main(), "##*##\n#...#\n#...#\n##+##\n");
                checkOutput("部屋 3×3（松明なし）", "3 3\n", () -> new Room().main(), "###\n#.#\n#+#\n");
                checkOutput("部屋 12×4（幅が偶数）", "12 4\n", () -> new Room().main(),
                        "##*##*##*###\n#..........#\n#..........#\n######+#####\n");
            }
            default -> { }
        }
    }
}
