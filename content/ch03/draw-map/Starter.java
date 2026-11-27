void main() {
    //@fold マップを読みこんで、勇者を置く（読むだけ）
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
    //@end
    // ここに書く //@write
}
