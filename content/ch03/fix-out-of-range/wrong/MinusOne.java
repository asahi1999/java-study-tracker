// expect: test
void main() {
    char[] row = {'#', '.', '*', '.', '*', '.', '#'};
    for (int i = 0; i < row.length - 1; i++) {
        System.out.print(row[i]);
    }
    System.out.println();
}
