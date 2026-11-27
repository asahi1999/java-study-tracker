void main() {
    String moves = "RRXDX";
    StringBuilder path = new StringBuilder();
    for (char m : moves.toCharArray()) {
        if (m != 'X') {
            path.append(m);
        }
    }
    System.out.println("歩いた道 " + path.toString());
    System.out.println(path.length() + " 歩");

    StringBuilder row = new StringBuilder("#.....#");
    row.setCharAt(3, '@');
    System.out.println(row.toString());

    String[] rows = "###/#.#/###".split("/");
    System.out.println(rows.length + " 行");
}
