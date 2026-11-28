// expect: exception java.lang.ArrayIndexOutOfBoundsException
void main() {
    String[] rows = {
        "#########",
        "#...#...#",
        "#.#.#.#.#",
        "#.#...#>#",
        "#########"
    };
    char[][] map = new char[rows.length][rows[0].length()];
    for (int y = 0; y < rows.length; y++) {
        for (int x = 0; x < rows[y].length(); x++) {
            map[y][x] = rows[x].charAt(y);
        }
    }
    map[1][1] = '@';
    for (int y = 0; y < map.length; y++) {
        for (int x = 0; x < map[y].length; x++) {
            System.out.print(map[y][x]);
        }
        System.out.println();
    }
}
