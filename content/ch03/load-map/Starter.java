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
            map[y][x] = '?'; //@write
        }
    }
    map[1][1] = '@';
    //@fold マップを描く（読むだけ）
    for (int y = 0; y < map.length; y++) {
        for (int x = 0; x < map[y].length; x++) {
            System.out.print(map[y][x]);
        }
        System.out.println();
    }
    //@end
}
