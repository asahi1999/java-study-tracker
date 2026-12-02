final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        checkOutput("show: 3個", "", () -> Main.show(java.util.List.of("薬", "金貨", "剣")),
                "1. 薬\n2. 金貨\n3. 剣\n");
        checkOutput("show: 1個", "", () -> Main.show(java.util.List.of("鍵")), "1. 鍵\n");
        checkOutput("show: からっぽ", "", () -> Main.show(java.util.List.of()), "持ち物なし\n");
    }
}
