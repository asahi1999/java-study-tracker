void main() {
    Scanner sc = new Scanner(System.in);
    int width = sc.nextInt();
    int height = sc.nextInt();

    for (int y = 0; y < height; y++) {
        for (int x = 0; x < width; x++) {
            if (y == 0 && x > 0 && x < width - 1 && x % 3 == 0) {
                System.out.print("*");
            } else if (y == height - 1 && x == width / 2) {
                System.out.print("+");
            } else if (y == 0 || y == height - 1 || x == 0 || x == width - 1) {
                System.out.print("#");
            } else {
                System.out.print(".");
            }
        }
        System.out.println();
    }
}
