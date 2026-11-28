class Monster {
    String name;
    int hp;

    Monster(String name, int hp) {
        this.name = name;
        this.hp = hp;
    }

    void hit(int damage) {
        hp = hp - damage;
        System.out.println(name + "に " + damage + " のダメージ（残り HP " + hp + "）");
    }
}

public class Main {
    public static void main(String[] args) {
        Monster slime = new Monster("スライム", 12);
        Monster bat = new Monster("コウモリ", 6);
        slime.hit(7);
        bat.hit(4);
        slime.hit(5);
    }
}
