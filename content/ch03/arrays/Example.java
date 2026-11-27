void main() {
    char[] row = {'#', '.', '.', '.', '.', '.', '#'};
    row[2] = '*';
    row[4] = '*';
    for (char tile : row) {
        System.out.print(tile);
    }
    System.out.println();
}
