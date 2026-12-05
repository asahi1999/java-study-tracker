// 魔物のすみか（段階3）
public class Lair {
    // 1行ずつの文字列から、マップを作る（読むだけ。第3章の手元課題の load と同じ）
    static char[][] load(String[] rows) {
        char[][] map = new char[rows.length][];
        for (int y = 0; y < rows.length; y++) {
            map[y] = rows[y].toCharArray();
        }
        return map;
    }

    // 魔物を turns ターン動かす。そのあと、勇者 @ と魔物の文字を書きこんだマップと、魔物の一覧を出す
    static void play(char[][] map, Pos hero, Enemy[] enemies, int turns) {
        // ここに書く
    }

    // 動かすところ。ターミナルで java Lair.java と打つと動く（判定には使わないので、自由に変えて試せる）
    public static void main(String[] args) {
        String[] rows = {
            "###########",
            "#...#.....#",
            "#.#.#.###.#",
            "#.#...#...#",
            "#.#####.#.#",
            "#.......#>#",
            "###########"
        };
        Enemy[] enemies = {
            new Slime(new Pos(7, 3)),
            new Chaser(new Pos(9, 1)),
            new Bat(new Pos(5, 1), "RRRRLLLL")
        };
        play(load(rows), new Pos(1, 5), enemies, 10);
    }
}
