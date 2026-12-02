final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        Main m = new Main();
        check("countWalls: #..+.# は 2", () -> m.countWalls("#..+.#".toCharArray()), 2);
        check("countWalls: ####### は 7", () -> m.countWalls("#######".toCharArray()), 7);
        check("countWalls: ..+.. は 0", () -> m.countWalls("..+..".toCharArray()), 0);
        check("countWalls: .##.# は 3", () -> m.countWalls(".##.#".toCharArray()), 3);
        check("countWalls: 空の行は 0", () -> m.countWalls(new char[0]), 0);
    }
}
