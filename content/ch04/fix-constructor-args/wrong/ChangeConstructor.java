// expect: compile incompatible-types
class Monster {
    String name;
    int hp;
    int power;

    Monster(int hp, String name, int power) {
        this.name = name;
        this.hp = hp;
        this.power = power;
    }
}

public class Main {
    public static void main(String[] args) {
        Monster slime = new Monster("スライム", 12, 3);
        Monster ghost = new Monster(20, "ゴースト", 5);
        System.out.println(slime.name + " HP " + slime.hp + " 攻撃 " + slime.power);
        System.out.println(ghost.name + " HP " + ghost.hp + " 攻撃 " + ghost.power);
    }
}
