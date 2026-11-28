// expect: compile incompatible-types
class Monster {
    String name;
    int hp;
    int power;

    Monster(String name, int hp, int power) {
        this.name = name;
        this.hp = hp;
        this.power = power;
    }

    boolean isAlive() {
        return hp > 0;
    }

    void attack(Hero target) {
        target.hp = target.hp - power;
        System.out.println(name + "の攻撃！ " + target.name + "に " + power + " のダメージ");
    }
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

    boolean isAlive() {
        return hp > 0;
    }

    void attack(Monster target) {
        target.hp = target.hp - power;
        System.out.println(name + "の攻撃！ " + target.name + "に " + power + " のダメージ");
    }
}

public class Main {
    public static void main(String[] args) {
        Hero yu = new Hero("ユウ", 30, 7);
        Monster goblin = new Monster("ゴブリン", 20, 5);
        int turn = 1;
        while (yu.isAlive() && goblin.isAlive()) {
            System.out.println("ターン " + turn);
            yu.attack(goblin);
            if (goblin.isAlive()) {
                goblin.attack(goblin);
            }
            turn++;
        }
        if (yu.isAlive()) {
            System.out.println(yu.name + "の勝ち！ 残り HP " + yu.hp);
        } else {
            System.out.println(goblin.name + "の勝ち…");
        }
    }
}
