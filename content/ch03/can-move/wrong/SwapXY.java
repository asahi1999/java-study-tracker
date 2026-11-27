// expect: exception java.lang.ArrayIndexOutOfBoundsException
boolean canMove(char[][] map, int x, int y) {
    return map[x][y] != '#';
}

void main() {
    String[] rows = {
        "#########",
        "#...#...#",
        "#.#.#.#.#",
        "#.#...#>#",
        "#########"
    };
    char[][] map = new char[rows.length][];
    for (int i = 0; i < rows.length; i++) {
        map[i] = rows[i].toCharArray();
    }
    System.out.println("床 (2, 1): " + canMove(map, 2, 1));
    System.out.println("壁 (0, 1): " + canMove(map, 0, 1));
    System.out.println("階段 (7, 3): " + canMove(map, 7, 3));
    System.out.println("壁 (2, 2): " + canMove(map, 2, 2));
}
