// expect: test
class Monster {
    private String name;
    private int hp;
    private int power;

    Monster(String name, int hp, int power) {
        this.name = name;
        this.hp = hp;
        this.power = power;
    }

    @Override
    public String toString() {
        System.out.println(name + "（HP " + hp + "・攻撃 " + power + "）");
        return "";
    }
}

public class Main {
    public static void main(String[] args) {
        Monster[] monsters = {
            new Monster("スライム", 12, 3),
            new Monster("コウモリ", 6, 4),
            new Monster("ゴブリン", 20, 5)
        };
        for (Monster m : monsters) {
            System.out.println(m);
        }
    }
}
