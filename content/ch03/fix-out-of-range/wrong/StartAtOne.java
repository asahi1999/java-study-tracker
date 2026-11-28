// expect: exception java.lang.ArrayIndexOutOfBoundsException
void main() {
    char[] row = {'#', '.', '*', '.', '*', '.', '#'};
    for (int i = 1; i <= row.length; i++) {
        System.out.print(row[i]);
    }
    System.out.println();
}
