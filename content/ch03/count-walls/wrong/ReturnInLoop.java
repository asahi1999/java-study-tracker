// expect: test
int countWalls(char[] row) {
    int walls = 0;
    for (char tile : row) {
        if (tile == '#') {
            walls++;
        }
        return walls;
    }
    return walls;
}

void main() {
    char[] row = "#..+.#".toCharArray();
    System.out.println("壁は " + countWalls(row) + " マス");
}
