// expect: test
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
    map[1][1] = '@';
    for (int y = 0; y < map.length; y++) {
        for (int x = 0; x < map.length; x++) {
            System.out.print(map[y][x]);
        }
        System.out.println();
    }
}
