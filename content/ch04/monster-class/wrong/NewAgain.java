// expect: compile already-defined
class Monster {
    String name;
    int hp;
    int power;
}

public class Main {
    public static void main(String[] args) {
        Monster slime = new Monster();
        slime.name = "スライム";
        slime.hp = 12;
        slime.power = 3;
        Monster bat = new Monster();
        Monster bat = new Monster();
        bat.name = "コウモリ";
        bat.hp = 6;
        bat.power = 4;
        System.out.println(slime.name + " HP " + slime.hp + " 攻撃 " + slime.power);
        System.out.println(bat.name + " HP " + bat.hp + " 攻撃 " + bat.power);
    }
}
