final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        check("load: 壊れた行が無いと、全部入る", () -> Main.load(new String[] { "hp=25", "gold=40" }).toString(),
                "{gold=40, hp=25}");
        check("load: 壊れた行は入れずに、続きを読む",
                () -> Main.load(new String[] { "hp=25", "gold=12O", "x=3", "y" }).toString(), "{hp=25, x=3}");
        checkOutput("load: 壊れた行を、番号と中身で報告する", "",
                () -> Main.load(new String[] { "hp=25", "gold=12O", "x=3", "y" }),
                "2行目が壊れている: gold=12O\n4行目が壊れている: y\n");
        checkOutput("load: 1行目が壊れている", "", () -> Main.load(new String[] { "hp", "x=1" }),
                "1行目が壊れている: hp\n");
        checkOutput("load: 壊れた行が無いときは、何も出さない", "", () -> Main.load(new String[] { "level=4" }), "");
        check("load: 空のセーブデータ", () -> Main.load(new String[0]).toString(), "{}");
    }
}
