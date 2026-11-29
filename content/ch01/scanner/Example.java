void main() {
    Scanner sc = new Scanner(System.in);
    String name = sc.nextLine();
    int attack = sc.nextInt();
    String weapon = sc.next();
    System.out.println(name + "の攻撃 " + attack);
    System.out.println("武器は " + weapon);
}
