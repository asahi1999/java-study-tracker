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
        int dx = Integer.compare(hero.x(), pos.x());
        if (dx != 0) {
            return new Pos(pos.x() + dx, pos.y());
        }
        int dy = Integer.compare(hero.y(), pos.y());
        return new Pos(pos.x(), pos.y() + dy);
    }
}

public class Main {
    static String at(Pos p) {
        return "(" + p.x() + ", " + p.y() + ")";
    }

    public static void main(String[] args) {
        Pos hero = new Pos(2, 1);
        Chaser c = new Chaser(new Pos(4, 3));
        for (int turn = 1; turn <= 3; turn++) {
            c.pos = c.next(hero);
            System.out.println(at(c.pos));
        }
    }
}
