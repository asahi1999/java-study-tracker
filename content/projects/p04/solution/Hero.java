// 勇者（段階1）
public class Hero {
    private String name;
    private int hp;
    private int maxHp;
    private int power;

    // 最初の HP は、最大 HP と同じ
    public Hero(String name, int maxHp, int power) {
        this.name = name;
        this.maxHp = maxHp;
        this.hp = maxHp;
        this.power = power;
    }

    public String getName() {
        return name;
    }

    public int getHp() {
        return hp;
    }

    // HP が残っているか
    public boolean isAlive() {
        return hp > 0;
    }

    // HP を amount だけ減らす。0 より下にはしない
    public void damage(int amount) {
        hp = Math.max(hp - amount, 0);
    }

    // 魔物を攻撃して、与えたダメージを返す（読むだけ。段階2で Monster の defend を書くと動く）
    public int attack(Monster target) {
        return target.defend(power);
    }

    // 「アサヒ HP [=======---] 21/30」の形
    @Override
    public String toString() {
        int bar = hp * 10 / maxHp;
        return name + " HP [" + "=".repeat(bar) + "-".repeat(10 - bar) + "] " + hp + "/" + maxHp;
    }
}
