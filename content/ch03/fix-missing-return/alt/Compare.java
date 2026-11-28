boolean isWall(char tile) {
    return tile == '#';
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
