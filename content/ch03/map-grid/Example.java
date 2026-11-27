void main() {
    String[] rows = {
        "#######",
        "#.....#",
        "#..>..#",
        "#######"
    };
    char[][] map = new char[rows.length][];
    for (int y = 0; y < rows.length; y++) {
        map[y] = rows[y].toCharArray();
    }
    map[1][2] = '@';
    for (int y = 0; y < map.length; y++) {
        for (int x = 0; x < map[y].length; x++) {
            System.out.print(map[y][x]);
        }
        System.out.println();
    }
}
