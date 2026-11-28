// expect: compile already-defined
class Monster {
    String name;
    int hp;
    int power;

    Monster(String name, int hp, int power) {
        String name = name;
        int hp = hp;
        int power = power;
    }
}

public class Main {
    public static void main(String[] args) {
        Monster slime = new Monster("スライム", 12, 3);
        Monster bat = new Monster("コウモリ", 6, 4);
        Monster goblin = new Monster("ゴブリン", 20, 5);
        System.out.println(slime.name + " HP " + slime.hp + " 攻撃 " + slime.power);
        System.out.println(bat.name + " HP " + bat.hp + " 攻撃 " + bat.power);
        System.out.println(goblin.name + " HP " + goblin.hp + " 攻撃 " + goblin.power);
    }
}
