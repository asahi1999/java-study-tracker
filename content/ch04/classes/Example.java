class Hero {
    String name;
    int hp;
}

public class Main {
    public static void main(String[] args) {
        Hero yu = new Hero();
        yu.name = "ユウ";
        yu.hp = 30;
        Hero mina = new Hero();
        mina.name = "ミナ";
        mina.hp = 25;
        mina.hp = mina.hp - 5;
        System.out.println(yu.name + " HP " + yu.hp);
        System.out.println(mina.name + " HP " + mina.hp);
    }
}
