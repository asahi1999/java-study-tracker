void main() {
    Scanner sc = new Scanner(System.in);
    int width = sc.nextInt();
    int height = sc.nextInt();

    for (int y = 0; y < height; y++) {
        for (int x = 0; x < width; x++) {
            System.out.print(".");
        }
        System.out.println();
    }
}
