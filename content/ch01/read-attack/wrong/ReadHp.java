// expect: exception java.util.NoSuchElementException
void main() {
    Scanner sc = new Scanner(System.in);
    String name = sc.nextLine();
    int hp = sc.nextInt();
    int attack = sc.nextInt();
    int guard = sc.nextInt();
    int damage = Math.max(attack - guard, 1);
    hp -= damage;
    System.out.printf("%sに %d のダメージ%n", name, damage);
    System.out.printf("%sの HP %d%n", name, hp);
}
