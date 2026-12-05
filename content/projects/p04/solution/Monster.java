// 魔物（段階2）
public class Monster {
    private String name;
    private int hp;
    private int maxHp;
    private int power;
    private int defense;

    // 最初の HP は、最大 HP と同じ
    public Monster(String name, int maxHp, int power, int defense) {
        this.name = name;
        this.maxHp = maxHp;
        this.hp = maxHp;
        this.power = power;
        this.defense = defense;
    }

    public String getName() {
        return name;
    }

    public int getHp() {
        return hp;
    }

    // HP が残っているか（読むだけ）
    public boolean isAlive() {
        return hp > 0;
    }

    // 攻撃の強さ attackPower から守りの分を引いたダメージ（最低 1）を受けて、そのダメージを返す。HP は 0 より下にしない
    public int defend(int attackPower) {
        int damage = Math.max(attackPower - defense, 1);
        hp = Math.max(hp - damage, 0);
        return damage;
    }

    // 勇者を攻撃して、与えたダメージを返す。ダメージは、この魔物の power そのまま
    public int attack(Hero target) {
        target.damage(power);
        return power;
    }

    // 勇者と同じ形（読むだけ）
    @Override
    public String toString() {
        int bar = hp * 10 / maxHp;
        return name + " HP [" + "=".repeat(bar) + "-".repeat(10 - bar) + "] " + hp + "/" + maxHp;
    }
}
