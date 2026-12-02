// expect: compile
void countWalls(char[] row) {
    int walls = 0;
    for (char tile : row) {
        if (tile == '#') {
            walls++;
        }
    }
    System.out.println(walls);
}

void main() {
    char[] row = "#..+.#".toCharArray();
    System.out.println("壁は " + countWalls(row) + " マス");
}
