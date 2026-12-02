// expect: test
void main() {
    Scanner sc = new Scanner(System.in);
    String name = sc.nextLine();
    int hp = 12;
    System.out.printf("%sに %d のダメージ%n", name, 4);
    System.out.printf("%sの HP %d%n", name, 8);
}
