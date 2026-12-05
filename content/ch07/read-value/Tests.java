final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        check("readValue: hp=30 は 30", () -> Main.readValue("hp=30", 1), 30);
        check("readValue: gold=120 は 120", () -> Main.readValue("gold=120", 2), 120);
        check("readValue: y=-1 は -1（マイナスも数）", () -> Main.readValue("y=-1", 4), -1);
        checkThrows("readValue: gold=12O（数字じゃない）は BrokenSaveException", BrokenSaveException.class,
                () -> Main.readValue("gold=12O", 2));
        checkThrows("readValue: x（= が無い）は BrokenSaveException", BrokenSaveException.class,
                () -> Main.readValue("x", 3));
        check("readValue: 数字じゃない行の例外に、番号と中身が入る", () -> {
            try {
                Main.readValue("gold=12O", 2);
                return "例外が起きなかった";
            } catch (BrokenSaveException e) {
                return e.lineNo + " " + e.line;
            }
        }, "2 gold=12O");
        check("readValue: = が無い行の例外に、番号と中身が入る", () -> {
            try {
                Main.readValue("level", 5);
                return "例外が起きなかった";
            } catch (BrokenSaveException e) {
                return e.lineNo + " " + e.line;
            }
        }, "5 level");
    }
}
