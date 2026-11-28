// expect: test
class Monster {
    String name;
    int hp;
    int power;

    Monster(String name, int hp, int power) {
        this.name = name;
        this.hp = hp;
        this.power = power;
    }
}

public class Main {
    public static void main(String[] args) {
        Monster slime = new Monster("スライム", 12, 3);
        Monster ghost = new Monster("ゴースト", 5, 20);
        System.out.println(slime.name + " HP " + slime.hp + " 攻撃 " + slime.power);
        System.out.println(ghost.name + " HP " + ghost.hp + " 攻撃 " + ghost.power);
    }
}
