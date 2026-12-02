final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        check("equals: 名前も強さも同じなら true", () -> new Item("剣", 5).equals(new Item("剣", 5)), true);
        check("equals: 強さが違えば false", () -> new Item("剣", 5).equals(new Item("剣", 9)), false);
        check("equals: 名前が違えば false", () -> new Item("剣", 5).equals(new Item("盾", 5)), false);
        check("equals: 名前は文字の中身で比べる", () -> new Item(new String("剣"), 5).equals(new Item("剣", 5)), true);
        check("equals: Item でないものは false", () -> new Item("剣", 5).equals("剣"), false);
        check("hashCode: equals が true の2つは同じ数",
                () -> java.util.Objects.hashCode(new Item("薬", 10)) == java.util.Objects.hashCode(new Item("薬", 10)),
                true);
    }
}
