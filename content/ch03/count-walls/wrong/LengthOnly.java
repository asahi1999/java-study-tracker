// expect: test
int countWalls(char[] row) {
    return row.length;
}

void main() {
    char[] row = "#..+.#".toCharArray();
    System.out.println("壁は " + countWalls(row) + " マス");
}
