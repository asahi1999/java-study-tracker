final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        char[][] maze = JqData.map(
                "###########",
                "#.....#...#",
                "#.###.#.#.#",
                "#...#...#.#",
                "###.#.###.#",
                "#........>#",
                "###########");
        check("迷路: 階段 (9, 5) まで 12 歩", () -> Main.distances(maze, new Pos(1, 1))[5][9], 12);
        check("迷路: スタートは 0 歩", () -> Main.distances(maze, new Pos(1, 1))[1][1], 0);
        check("迷路: (9, 1) まで 12 歩", () -> Main.distances(maze, new Pos(1, 1))[1][9], 12);
        check("迷路: (9, 3) まで 14 歩", () -> Main.distances(maze, new Pos(1, 1))[3][9], 14);
        check("迷路: 壁は -1 のまま", () -> Main.distances(maze, new Pos(1, 1))[2][2], -1);
        char[][] closed = JqData.map(
                "#######",
                "#..#..#",
                "#######");
        check("閉じた部屋: となりの床は 1 歩", () -> Main.distances(closed, new Pos(1, 1))[1][2], 1);
        check("閉じた部屋: 壁の向こうは -1", () -> Main.distances(closed, new Pos(1, 1))[1][4], -1);
    }
}
