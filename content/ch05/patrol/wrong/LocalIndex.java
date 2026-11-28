// expect: test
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

class Bat extends Monster {
    Dir[] route;
    int index;

    Bat(Pos pos, Dir[] route) {
        super("コウモリ", 'B', pos);
        this.route = route;
    }

    @Override
    Pos next(Pos hero) {
        int index = 0;
        Dir d = route[index];
        index = (index + 1) % route.length;
        return pos.move(d);
    }
}

public class Main {
    static String at(Pos p) {
        return "(" + p.x() + ", " + p.y() + ")";
    }

    public static void main(String[] args) {
        Pos hero = new Pos(1, 1);
        Dir[] route = { Dir.RIGHT, Dir.RIGHT, Dir.LEFT, Dir.LEFT };
        Bat bat = new Bat(new Pos(5, 1), route);
        for (int turn = 1; turn <= 6; turn++) {
            bat.pos = bat.next(hero);
            System.out.println("ターン " + turn + ": " + at(bat.pos));
        }
    }
}
