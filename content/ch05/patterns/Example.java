sealed interface Item permits Potion, Gold {
}

record Potion(int heal) implements Item {
}

record Gold(int amount) implements Item {
}

public class Main {
    static String label(Item item) {
        return switch (item) {
            case Potion(int heal) -> "薬（HP +" + heal + "）";
            case Gold(int amount) -> "金貨 " + amount + " 枚";
        };
    }

    public static void main(String[] args) {
        Item[] bag = { new Potion(10), new Gold(30), new Gold(5) };
        int total = 0;
        for (Item item : bag) {
            System.out.println(label(item));
            if (item instanceof Gold g) {
                total += g.amount();
            }
        }
        System.out.println("金貨の合計 " + total);
    }
}
