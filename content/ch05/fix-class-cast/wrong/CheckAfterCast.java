// expect: exception java.lang.ClassCastException
record Pos(int x, int y) {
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

    int distance(Pos hero) {
        return Math.abs(hero.x() - pos.x()) + Math.abs(hero.y() - pos.y());
    }
}

public class Main {
    public static void main(String[] args) {
        Pos hero = new Pos(1, 1);
        Monster[] monsters = {
            new Chaser(new Pos(4, 3)),
            new Slime(new Pos(5, 3)),
            new Chaser(new Pos(7, 1))
        };
        for (Monster m : monsters) {
            Chaser c = (Chaser) m;
            if (m instanceof Chaser) {
                System.out.println(m.name + " 勇者まで " + c.distance(hero) + " マス");
            } else {
                System.out.println(m.name);
            }
        }
    }
}
