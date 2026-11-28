class Hero {
    private String name;
    private int hp;
    private int maxHp;

    Hero(String name, int maxHp) {
        this.name = name;
        this.hp = maxHp;
        this.maxHp = maxHp;
    }

    int getHp() {
        return hp;
    }

    void damage(int amount) {
        hp = Math.max(hp - amount, 0);
    }

    @Override
    public String toString() {
        return name + " HP " + hp + "/" + maxHp;
    }
}

public class Main {
    static void show(Hero h) {
        System.out.println("[" + h + "]");
    }

    public static void main(String[] args) {
        Hero yu = new Hero("ユウ", 30);
        yu.damage(12);
        System.out.println(yu);
        show(yu);
        System.out.println(yu.getHp());
    }
}
