//@fold canMove・dx・dy（読むだけ）
boolean canMove(char[][] map, int x, int y) {
    return map[y][x] != '#';
}

int dx(char m) {
    return switch (m) {
        case 'R' -> 1;
        case 'L' -> -1;
        default -> 0;
    };
}

int dy(char m) {
    return switch (m) {
        case 'D' -> 1;
        case 'U' -> -1;
        default -> 0;
    };
}
//@end

String walkedPath(char[][] map, int x, int y, String moves) {
    StringBuilder path = new StringBuilder();
    // ここに書く //@write
    return path.toString();
}

void main() {
    //@fold マップを読みこむ（読むだけ）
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
    //@end
    String[] tries = {"RRRDD", "DDDRR", "LURRDDRR"};
    for (String moves : tries) {
        String path = walkedPath(map, 1, 1, moves);
        System.out.println(moves + " → " + path + "（" + path.length() + " 歩）");
    }
}
