void main() {
    Scanner sc = new Scanner(System.in);
    int hp = sc.nextInt();
    int maxHp = sc.nextInt();

    int shown = Math.max(Math.min(hp, maxHp), 0);
    int filled = shown * 10 / maxHp;
    String bar = "=".repeat(filled) + "-".repeat(10 - filled);
    System.out.println("HP [" + bar + "] " + shown + "/" + maxHp);
}
