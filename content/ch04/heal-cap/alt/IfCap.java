class Hero {
    private String name;
    private int hp;
    private int maxHp;

    Hero(String name, int maxHp) {
        this.name = name;
        this.hp = maxHp;
        this.maxHp = maxHp;
    }

    void damage(int amount) {
        hp = Math.max(hp - amount, 0);
    }

    void heal(int amount) {
        hp = hp + amount;
        if (hp > maxHp) {
            hp = maxHp;
        }
    }

    @Override
    public String toString() {
        return name + " HP " + hp + "/" + maxHp;
    }
}

public class Main {
    public static void main(String[] args) {
        Hero yu = new Hero("ユウ", 30);
        yu.damage(12);
        System.out.println(yu);
        yu.heal(5);
        System.out.println(yu);
        yu.heal(20);
        System.out.println(yu);
    }
}
