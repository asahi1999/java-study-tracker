void main() {
    String name = "アサヒ";
    int level = 3;
    int hp = 24;
    int maxHp = 30;
    int attack = 7;
    int exp = 85;
    int nextExp = 120;

    System.out.println("==== ステータス ====");
    System.out.println("名前: " + name);
    System.out.println("Lv: " + level);
    System.out.println("HP: " + hp + " / " + maxHp);
    System.out.println("攻撃: " + attack);
    System.out.println("次のレベルまで: " + (nextExp - exp));
}
