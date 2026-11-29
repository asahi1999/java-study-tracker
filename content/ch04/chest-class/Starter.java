// ここに Chest のクラスを書く //@write

public class Main {
    public static void main(String[] args) {
        Chest potion = new Chest("薬", 30);
        Chest key = new Chest("鍵", 0);
        System.out.println(potion.item + " " + potion.gold);
        System.out.println(key.label());
    }
}
