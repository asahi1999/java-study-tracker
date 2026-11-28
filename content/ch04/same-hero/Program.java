class Hero {
    String name;
    int hp;
}

public class Main {
    public static void main(String[] args) {
        Hero yu = new Hero();
        yu.name = "ユウ";
        yu.hp = 30;
        Hero leader = yu;
        leader.hp = leader.hp - 10;
        Hero copy = new Hero();
        copy.name = yu.name;
        copy.hp = yu.hp;
        copy.hp = copy.hp - 5;
        System.out.println(yu.hp);
        System.out.println(copy.hp);
    }
}
