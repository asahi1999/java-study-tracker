final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        Main m = new Main();
        check("twice(3) は 6", () -> m.twice(3), 6);
        check("twice(0) は 0", () -> m.twice(0), 0);
        checkNear("half(3) は 1.5", () -> m.half(3), 1.5, 1e-9);
        checkOutput("show(2) は ##", "", () -> m.show(2), "##\n");
        checkThrows("divide(1, 0) は例外", ArithmeticException.class, () -> m.divide(1, 0));
    }
}
