// expect: compile
boolean isWall(char tile) {
    if (tile == '#') {
        return true;
        return false;
    }
}

void main() {
    char[] row = "#..+.#".toCharArray();
    int walls = 0;
    for (char tile : row) {
        if (isWall(tile)) {
            walls++;
        }
    }
    System.out.println("壁は " + walls + " マス");
}
