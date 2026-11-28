class Monster {
    //@fold Monster の中身（読むだけ）
    String name;
    int hp;
    int power;

    Monster(String name, int hp, int power) {
        this.name = name;
        this.hp = hp;
        this.power = power;
    }
    //@end
}

class Hero {
    String name;
    int hp;
    int power;

    Hero(String name, int hp, int power) {
        this.name = name;
        this.hp = hp;
        this.power = power;
    }

    void attack(Monster target) {
        // ここに書く //@write
    }
}

public class Main {
    public static void main(String[] args) {
        Hero yu = new Hero("ユウ", 30, 6);
        Monster slime = new Monster("スライム", 12, 3);
        yu.attack(slime);
        yu.attack(slime);
        System.out.println(slime.name + "の HP " + slime.hp);
        System.out.println(yu.name + "の HP " + yu.hp);
    }
}
