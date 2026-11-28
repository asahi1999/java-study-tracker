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

class Bat extends Monster {
    Bat(Pos pos) {
        super("コウモリ", 'B', pos);
    }

    @Override
    Pos next(Pos hero) {
        return new Pos(pos.x() + 1, pos.y());
    }
}

public class Main {
    public static void main(String[] args) {
        Pos hero = new Pos(1, 1);
        Monster[] monsters = { new Slime(new Pos(5, 3)), new Bat(new Pos(2, 1)) };
        for (Monster m : monsters) {
            m.pos = m.next(hero);
            System.out.println(m.name + " (" + m.pos.x() + ", " + m.pos.y() + ")");
        }
    }
}
