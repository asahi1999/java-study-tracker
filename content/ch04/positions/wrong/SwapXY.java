// expect: exception java.lang.ArrayIndexOutOfBoundsException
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
        map[hero.x()][hero.y()] = '@';
        map[slime.pos.x()][slime.pos.y()] = slime.mark;
        for (char[] row : map) {
            System.out.println(new String(row));
        }
    }
}
