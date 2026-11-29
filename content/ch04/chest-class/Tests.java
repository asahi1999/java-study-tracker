final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        check("new Chest(\"薬\", 30) の item は 薬", () -> new Chest("薬", 30).item, "薬");
        check("new Chest(\"薬\", 30) の gold は 30", () -> new Chest("薬", 30).gold, 30);
        check("label: 剣と 120 は 剣（金貨 120）", () -> new Chest("剣", 120).label(), "剣（金貨 120）");
        check("label: 鍵と 0 は 鍵（金貨 0）", () -> new Chest("鍵", 0).label(), "鍵（金貨 0）");
        Chest first = new Chest("薬", 30);
        Chest second = new Chest("盾", 75);
        check("2つ目を作っても、1つ目の label は 薬（金貨 30）", () -> first.label(), "薬（金貨 30）");
        check("2つ目の label は 盾（金貨 75）", () -> second.label(), "盾（金貨 75）");
    }
}
