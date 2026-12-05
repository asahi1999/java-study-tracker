// 勇者（段階1）
public class Hero {
    private String name;
    private int hp;
    private int maxHp;
    private int power;

    // 最初の HP は、最大 HP と同じ
    public Hero(String name, int maxHp, int power) {
        // ここに書く
    }

    public String getName() {
        return name;
    }

    public int getHp() {
        return hp;
    }

    // HP が残っているか
    public boolean isAlive() {
        return false; // ここを書きかえる
    }

    // HP を amount だけ減らす。0 より下にはしない
    public void damage(int amount) {
        // ここに書く
    }

    // 魔物を攻撃して、与えたダメージを返す（読むだけ。段階2で Monster の defend を書くと動く）
    public int attack(Monster target) {
        return target.defend(power);
    }

    // 「アサヒ HP [=======---] 21/30」の形
    @Override
    public String toString() {
        return ""; // ここを書きかえる
    }
}
