// expect: test
record Pos(int x, int y) {
}

interface OnMap {
    Pos where();
    char mark();
}

class Hero implements OnMap {
    Pos pos;

    Hero(Pos pos) {
        this.pos = pos;
    }

    public Pos where() {
        return pos;
    }

    public char mark() {
        return '@';
    }
}

class Chest implements OnMap {
    Pos pos;

    Chest(Pos pos) {
        this.pos = pos;
    }

    public Pos where() {
        return pos;
    }

    public char mark() {
        return '$';
    }
}

public class Main {
    public static void main(String[] args) {
        String[] rows = {
            "#######",
            "#.....#",
            "#.....#",
            "#.....#",
            "#######"
        };
        char[][] map = new char[rows.length][];
        for (int i = 0; i < rows.length; i++) {
            map[i] = rows[i].toCharArray();
        }
        OnMap[] things = { new Hero(new Pos(1, 1)), new Chest(new Pos(5, 1)), new Chest(new Pos(3, 3)) };
        for (OnMap t : things) {
            map[t.where().y()][t.where().x()] = t.mark();
        }
        for (char[] row : map) {
            System.out.println(new String(row));
        }
    }
}
