class Monster {
    static int count = 0;
    String name;
    int id;

    Monster(String name) {
        this.name = name;
        count++;
        id = count;
    }
}

public class Main {
    public static void main(String[] args) {
        Monster a = new Monster("スライム");
        Monster b = new Monster("コウモリ");
        Monster c = new Monster("ゴブリン");
        System.out.println(a.name + " " + a.id);
        System.out.println("全部で " + Monster.count);
    }
}
