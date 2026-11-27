// expect: test
boolean canMove(char[][] map, int x, int y) {
    return map[y][x] != '#';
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
    int x = 1;
    int y = 1;
    String moves = "RRRDDRR";
    for (char m : moves.toCharArray()) {
        int dx = switch (m) {
            case 'R' -> 1;
            case 'L' -> -1;
            default -> 0;
        };
        int dy = switch (m) {
            case 'D' -> 1;
            case 'U' -> -1;
            default -> 0;
        };
        if (canMove(map, x + dx, y + dy)) {
            x += dx;
            y += dy;
            map[y][x] = '*';
        }
    }
    map[y][x] = '@';
    for (char[] row : map) {
        System.out.println(new String(row));
    }
}
