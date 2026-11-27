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

int goalStep(char[][] map, int x, int y, String moves) {
    int steps = 0;
    for (char m : moves.toCharArray()) {
        int nx = x + dx(m);
        int ny = y + dy(m);
        if (canMove(map, nx, ny)) {
            x = nx;
            y = ny;
            steps++;
        }
        if (map[y][x] == '>') {
            break;
        }
    }
    if (map[y][x] == '>') {
        return steps;
    }
    return -1;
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
    String[] tries = {"RRDDRRUURRDD", "RRRDDRRUURRDDUU", "RRDDRR"};
    for (String moves : tries) {
        int step = goalStep(map, 1, 1, moves);
        if (step == -1) {
            System.out.println(moves + " → 着かない");
        } else {
            System.out.println(moves + " → " + step + " 歩でゴール");
        }
    }
}
