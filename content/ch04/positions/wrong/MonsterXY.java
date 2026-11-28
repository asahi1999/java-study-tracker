// expect: compile cannot-find-symbol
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
        Pos hero = new Pos(1, 1);
        Monster slime = new Monster("スライム", 'S', new Pos(5, 3));
        map[hero.y()][hero.x()] = '@';
        map[slime.y()][slime.x()] = slime.mark;
        for (char[] row : map) {
            System.out.println(new String(row));
        }
    }
}
