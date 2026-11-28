void main() {
    String[] rows = {
        "#####",
        "#.$.#",
        "#..>#",
        "#####"
    };
    char[][] map = new char[rows.length][];
    for (int y = 0; y < rows.length; y++) {
        map[y] = rows[y].toCharArray();
    }
    System.out.println(map[1][2]);
    System.out.println(map[2][3]);
    System.out.println(map.length);
    System.out.println(map[0].length);
}
