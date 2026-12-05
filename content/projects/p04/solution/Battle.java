// 戦い（段階3）
public class Battle {
    // 勇者と魔物を、どちらかがたおれるまで戦わせて、ログを出す
    static void fight(Hero hero, Monster monster) {
        System.out.println(monster.getName() + "があらわれた！");
        int turn = 1;
        while (hero.isAlive() && monster.isAlive()) {
            System.out.println("ターン " + turn);
            int given = hero.attack(monster);
            System.out.println(hero.getName() + "の攻撃！ " + monster.getName() + "に " + given + " のダメージ");
            if (monster.isAlive()) {
                int taken = monster.attack(hero);
                System.out.println(monster.getName() + "の攻撃！ " + hero.getName() + "に " + taken + " のダメージ");
            }
            turn++;
        }
        if (hero.isAlive()) {
            System.out.println(monster.getName() + "をたおした！ " + hero);
        } else {
            System.out.println(hero.getName() + "はたおれた…");
        }
    }

    // 動かすところ。ターミナルで java Battle.java と打つと動く（判定には使わないので、自由に変えて試せる）
    public static void main(String[] args) {
        Hero hero = new Hero("アサヒ", 30, 10);
        System.out.println(hero);
        fight(hero, new Monster("スライム", 20, 3, 4));
        fight(hero, new Monster("ゴーレム", 24, 4, 6));
    }
}
