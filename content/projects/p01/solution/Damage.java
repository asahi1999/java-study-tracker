void main() {
    Scanner sc = new Scanner(System.in);
    int attack = sc.nextInt();
    int defense = 4;
    int slimeHp = 20;

    int damage = Math.max(attack - defense, 1);
    int left = Math.max(slimeHp - damage, 0);
    int filled = left * 10 / slimeHp;
    System.out.println("勇者の攻撃! スライムに " + damage + " のダメージ");
    System.out.println("スライム HP [" + "=".repeat(filled) + "-".repeat(10 - filled) + "] " + left + "/" + slimeHp);
}
