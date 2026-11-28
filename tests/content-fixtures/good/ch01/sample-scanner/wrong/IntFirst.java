// expect: exception java.util.InputMismatchException
void main() {
    Scanner sc = new Scanner(System.in);
    int n = sc.nextInt();
    String name = sc.nextLine();
    System.out.println(name + ": " + n * 2);
}
