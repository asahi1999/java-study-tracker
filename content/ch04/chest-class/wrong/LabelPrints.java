// expect: compile
class Chest {
    String item;
    int gold;

    Chest(String item, int gold) {
        this.item = item;
        this.gold = gold;
    }

    void label() {
        System.out.println(item + "（金貨 " + gold + "）");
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
