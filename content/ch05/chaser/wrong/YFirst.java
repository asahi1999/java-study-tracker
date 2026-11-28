// expect: test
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
        int dy = Integer.compare(hero.y(), pos.y());
        if (dy != 0) {
            return new Pos(pos.x(), pos.y() + dy);
        }
        int dx = Integer.compare(hero.x(), pos.x());
        return new Pos(pos.x() + dx, pos.y());
    }
}

public class Main {
    static String at(Pos p) {
        return "(" + p.x() + ", " + p.y() + ")";
    }

    public static void main(String[] args) {
        Pos hero = new Pos(3, 2);
        Chaser a = new Chaser(new Pos(6, 4));
        Chaser b = new Chaser(new Pos(1, 1));
        for (int turn = 1; turn <= 4; turn++) {
            a.pos = a.next(hero);
            b.pos = b.next(hero);
            System.out.println("ターン " + turn + ": A " + at(a.pos) + " B " + at(b.pos));
        }
    }
}
