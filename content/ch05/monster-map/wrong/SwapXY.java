// expect: exception java.lang.ArrayIndexOutOfBoundsException
enum Dir {
    UP, RIGHT, DOWN, LEFT
}

record Pos(int x, int y) {
    Pos move(Dir d) {
        return switch (d) {
            case UP -> new Pos(x, y - 1);
            case RIGHT -> new Pos(x + 1, y);
            case DOWN -> new Pos(x, y + 1);
            case LEFT -> new Pos(x - 1, y);
        };
    }
}

abstract class Monster {
    String name;
    char mark;
    Pos pos;

    Monster(String name, char mark, Pos pos) {
        this.name = name;
        this.mark = mark;
        this.pos = pos;
    }

    abstract Pos next(Pos hero);
}

class Slime extends Monster {
    Slime(Pos pos) {
        super("スライム", 'S', pos);
    }

    @Override
    Pos next(Pos hero) {
        return pos;
    }
}

class Chaser extends Monster {
    Chaser(Pos pos) {
        super("チェイサー", 'C', pos);
    }

    @Override
    Pos next(Pos hero) {
        int dx = Integer.compare(hero.x(), pos.x());
        if (dx != 0) {
            return new Pos(pos.x() + dx, pos.y());
        }
        int dy = Integer.compare(hero.y(), pos.y());
        return new Pos(pos.x(), pos.y() + dy);
    }
}

class Bat extends Monster {
    Dir[] route;
    int index;

    Bat(Pos pos, Dir[] route) {
        super("コウモリ", 'B', pos);
        this.route = route;
    }

    @Override
    Pos next(Pos hero) {
        Dir d = route[index];
        index = (index + 1) % route.length;
        return pos.move(d);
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
        Pos hero = new Pos(1, 3);
        Dir[] route = { Dir.RIGHT, Dir.RIGHT, Dir.LEFT, Dir.LEFT };
        Monster[] monsters = {
            new Slime(new Pos(5, 3)),
            new Chaser(new Pos(3, 1)),
            new Bat(new Pos(5, 1), route)
        };
        for (int turn = 1; turn <= 3; turn++) {
            for (Monster m : monsters) {
                m.pos = m.next(hero);
            }
        }
        map[hero.y()][hero.x()] = '@';
        for (Monster m : monsters) {
            map[m.pos.x()][m.pos.y()] = m.mark;
        }
        for (char[] row : map) {
            System.out.println(new String(row));
        }
    }
}
