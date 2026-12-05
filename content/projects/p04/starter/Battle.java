// 戦い（段階3）
public class Battle {
    // 勇者と魔物を、どちらかがたおれるまで戦わせて、ログを出す
    static void fight(Hero hero, Monster monster) {
        System.out.println(monster.getName() + "があらわれた！");
        // ここに書く（ターンをくりかえし、最後に勝ち負けを出す）
    }

    // 動かすところ。ターミナルで java Battle.java と打つと動く（判定には使わないので、自由に変えて試せる）
    public static void main(String[] args) {
        Hero hero = new Hero("アサヒ", 30, 10);
        System.out.println(hero);
        fight(hero, new Monster("スライム", 20, 3, 4));
        fight(hero, new Monster("ゴーレム", 24, 4, 6));
    }
}
