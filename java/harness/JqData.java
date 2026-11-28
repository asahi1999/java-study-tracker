/** テスト関数（Tests.java）で使う、データを作る道具（設計書 5-3） */
final class JqData {
    private JqData() {}

    /** 行の文字列から char[][] のマップを作る（JqData.map("###", "#@#", "###")） */
    static char[][] map(String... rows) {
        char[][] out = new char[rows.length][];
        for (int i = 0; i < rows.length; i++) out[i] = rows[i].toCharArray();
        return out;
    }
}
