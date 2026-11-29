// expect: test
class Chest {
    String item;
    int gold;

    Chest(String item, int gold) {
        item = item;
        gold = gold;
    }

    String label() {
        return item + "（金貨 " + gold + "）";
    }
}

public class Main {
    public static void main(String[] args) {
        Chest potion = new Chest("薬", 30);
        Chest key = new Chest("鍵", 0);
        System.out.println(potion.item + " " + potion.gold);
        System.out.println(key.label());
    }
}
