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

String walkedPath(char[][] map, int x, int y, String moves) {
    StringBuilder path = new StringBuilder();
    for (int i = 0; i < moves.length(); i++) {
        char m = moves.charAt(i);
        if (canMove(map, x + dx(m), y + dy(m))) {
            x += dx(m);
            y += dy(m);
            path.append(m);
        }
    }
    return path.toString();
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
    String[] tries = {"RRRDD", "DDDRR", "LURRDDRR"};
    for (String moves : tries) {
        String path = walkedPath(map, 1, 1, moves);
        System.out.println(moves + " → " + path + "（" + path.length() + " 歩）");
    }
}
