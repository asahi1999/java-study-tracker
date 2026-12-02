// expect: test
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

class Golem extends Monster {
    Golem(Pos pos) {
        super("ゴーレム", 'O', pos);
    }

    @Override
    Pos next(Pos hero) {
        return new Pos(pos.x(), pos.y() - 1);
    }
}

public class Main {
    static String at(Pos p) {
        return "(" + p.x() + ", " + p.y() + ")";
    }

    public static void main(String[] args) {
        Pos hero = new Pos(1, 1);
        Monster[] monsters = { new Slime(new Pos(5, 3)), new Golem(new Pos(3, 1)) };
        for (int turn = 1; turn <= 2; turn++) {
            for (Monster m : monsters) {
                m.pos = m.next(hero);
            }
        }
        for (Monster m : monsters) {
            System.out.println(m.name + " " + m.mark + " " + at(m.pos));
        }
    }
}
