// expect: test
void main() {
    Scanner sc = new Scanner(System.in);
    int w = sc.nextInt();
    int h = sc.nextInt();
    for (int y = 0; y < h; y++) {
        for (int x = 0; x < w; x++) {
            if (y == 4 && x == w / 2) {
                System.out.print("+");
            } else if (y == 0 || y == h - 1 || x == 0 || x == w - 1) {
                System.out.print("#");
            } else {
                System.out.print(".");
            }
        }
        System.out.println();
    }
}
