// p04 の段階ごとのテスト。Hero・Monster のメソッドと、Battle.fight のログを確かめる
final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        switch (stage) {
            case 1 -> {
                check("new Hero(\"アサヒ\", 30, 10) の名前と HP", () -> {
                    Hero h = new Hero("アサヒ", 30, 10);
                    return h.getName() + " " + h.getHp();
                }, "アサヒ 30");
                check("toString: HP 30/30", () -> new Hero("アサヒ", 30, 10).toString(),
                        "アサヒ HP [==========] 30/30");
                check("damage(9) のあとの toString", () -> {
                    Hero h = new Hero("アサヒ", 30, 10);
                    h.damage(9);
                    return h.toString();
                }, "アサヒ HP [=======---] 21/30");
                check("damage(25) のあとの toString（切り捨て）", () -> {
                    Hero h = new Hero("ユウ", 30, 5);
                    h.damage(25);
                    return h.toString();
                }, "ユウ HP [=---------] 5/30");
                check("damage(50): HP は 0 で止まる", () -> {
                    Hero h = new Hero("アサヒ", 30, 10);
                    h.damage(50);
                    return h.getHp();
                }, 0);
                check("isAlive: HP 30 なら true", () -> new Hero("アサヒ", 30, 10).isAlive(), true);
                check("isAlive: damage(30) のあとは false", () -> {
                    Hero h = new Hero("アサヒ", 30, 10);
                    h.damage(30);
                    return h.isAlive();
                }, false);
            }
            case 2 -> {
                check("new Monster(\"スライム\", 20, 3, 4) の名前と HP", () -> {
                    Monster m = new Monster("スライム", 20, 3, 4);
                    return m.getName() + " " + m.getHp();
                }, "スライム 20");
                check("defend(10): 守り 4 を引いて 6 のダメージ（戻り値と toString）", () -> {
                    Monster m = new Monster("スライム", 20, 3, 4);
                    return m.defend(10) + " " + m;
                }, "6 スライム HP [=======---] 14/20");
                check("defend(3): 守りより弱くても 1 のダメージ（戻り値と toString）", () -> {
                    Monster m = new Monster("スライム", 20, 3, 4);
                    return m.defend(3) + " " + m;
                }, "1 スライム HP [=========-] 19/20");
                check("defend(30): HP は 0 で止まる（戻り値と toString）", () -> {
                    Monster m = new Monster("スライム", 20, 3, 4);
                    return m.defend(30) + " " + m;
                }, "26 スライム HP [----------] 0/20");
                check("attack: ゴーレム（力 4）がアサヒを攻撃（戻り値とアサヒの toString）", () -> {
                    Hero h = new Hero("アサヒ", 30, 10);
                    Monster m = new Monster("ゴーレム", 24, 4, 6);
                    return m.attack(h) + " " + h;
                }, "4 アサヒ HP [========--] 26/30");
                check("Hero の attack: アサヒ（力 10）がゴーレム（守り 6）を攻撃", () -> {
                    Hero h = new Hero("アサヒ", 30, 10);
                    Monster m = new Monster("ゴーレム", 24, 4, 6);
                    return h.attack(m) + " " + m;
                }, "4 ゴーレム HP [========--] 20/24");
            }
            case 3 -> {
                checkOutput("fight: アサヒ（30, 10）とコウモリ（5, 9, 0）。1ターンでたおす", "",
                        () -> Battle.fight(new Hero("アサヒ", 30, 10), new Monster("コウモリ", 5, 9, 0)),
                        """
                        コウモリがあらわれた！
                        ターン 1
                        アサヒの攻撃！ コウモリに 10 のダメージ
                        コウモリをたおした！ アサヒ HP [==========] 30/30
                        """);
                checkOutput("fight: アサヒ（30, 10）とスライム（20, 3, 4）。勝ち", "",
                        () -> Battle.fight(new Hero("アサヒ", 30, 10), new Monster("スライム", 20, 3, 4)),
                        """
                        スライムがあらわれた！
                        ターン 1
                        アサヒの攻撃！ スライムに 6 のダメージ
                        スライムの攻撃！ アサヒに 3 のダメージ
                        ターン 2
                        アサヒの攻撃！ スライムに 6 のダメージ
                        スライムの攻撃！ アサヒに 3 のダメージ
                        ターン 3
                        アサヒの攻撃！ スライムに 6 のダメージ
                        スライムの攻撃！ アサヒに 3 のダメージ
                        ターン 4
                        アサヒの攻撃！ スライムに 6 のダメージ
                        スライムをたおした！ アサヒ HP [=======---] 21/30
                        """);
                checkOutput("fight: ユウ（12, 5）とドラゴン（50, 7, 2）。負け", "",
                        () -> Battle.fight(new Hero("ユウ", 12, 5), new Monster("ドラゴン", 50, 7, 2)),
                        """
                        ドラゴンがあらわれた！
                        ターン 1
                        ユウの攻撃！ ドラゴンに 3 のダメージ
                        ドラゴンの攻撃！ ユウに 7 のダメージ
                        ターン 2
                        ユウの攻撃！ ドラゴンに 3 のダメージ
                        ドラゴンの攻撃！ ユウに 7 のダメージ
                        ユウはたおれた…
                        """);
            }
            default -> { }
        }
    }
}
