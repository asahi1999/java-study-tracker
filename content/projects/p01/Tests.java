// p01 の段階ごとのテスト。段階で書くファイルの main を、入力を変えて動かす
final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        switch (stage) {
            case 1 -> checkOutput("ステータスの6行", "", () -> new Status().main(),
                    "==== ステータス ====\n名前: アサヒ\nLv: 3\nHP: 24 / 30\n攻撃: 7\n次のレベルまで: 35\n");
            case 2 -> {
                checkOutput("入力 21 30", "21 30\n", () -> new HpBar().main(), "HP [=======---] 21/30\n");
                checkOutput("入力 5 30（切り捨て）", "5 30\n", () -> new HpBar().main(), "HP [=---------] 5/30\n");
                checkOutput("入力 0 30", "0 30\n", () -> new HpBar().main(), "HP [----------] 0/30\n");
                checkOutput("入力 40 30（最大より大きい）", "40 30\n", () -> new HpBar().main(), "HP [==========] 30/30\n");
                checkOutput("入力 -3 12（0 より小さい）", "-3 12\n", () -> new HpBar().main(), "HP [----------] 0/12\n");
            }
            case 3 -> {
                checkOutput("攻撃力 10", "10\n", () -> new Damage().main(),
                        "勇者の攻撃! スライムに 6 のダメージ\nスライム HP [=======---] 14/20\n");
                checkOutput("攻撃力 3（最低 1）", "3\n", () -> new Damage().main(),
                        "勇者の攻撃! スライムに 1 のダメージ\nスライム HP [=========-] 19/20\n");
                checkOutput("攻撃力 30（HP は 0 まで）", "30\n", () -> new Damage().main(),
                        "勇者の攻撃! スライムに 26 のダメージ\nスライム HP [----------] 0/20\n");
            }
            default -> { }
        }
    }
}
