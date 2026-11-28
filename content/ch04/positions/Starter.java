record Pos(int x, int y) {
}

class Monster {
    String name;
    char mark;
    Pos pos;

    Monster(String name, char mark, Pos pos) {
        this.name = name;
        this.mark = mark;
        this.pos = pos;
    }
}

public class Main {
    public static void main(String[] args) {
        //@fold マップを読みこむ（読むだけ）
        String[] rows = {
            "#########",
            "#...#...#",
            "#.#.#.#.#",
            "#.#...#>#",
            "#########"
        };
        char[][] map = new char[rows.length][];
        for (int i = 0; i < rows.length; i++) {
            map[i] = rows[i].toCharArray();
        }
        //@end
        Pos hero = new Pos(1, 1);
        Monster slime = new Monster("スライム", 'S', new Pos(5, 3));
        // ここに2行 //@write
        //@fold マップを描く（読むだけ）
        for (char[] row : map) {
            System.out.println(new String(row));
        }
        //@end
    }
}
