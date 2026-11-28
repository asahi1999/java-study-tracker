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

class Slime extends Monster {
    Slime(Pos pos) {
        super("スライム", 'S', pos);
    }
}

class Ghost extends Monster {
    Ghost(Pos pos) {
        super("ゴースト", 'G', pos);
    }

    @Override
    Pos next(Pos hero) {
        return new Pos(pos.x(), pos.y() - 1);
    }
}

public class Main {
    public static void main(String[] args) {
        Pos hero = new Pos(1, 1);
        Monster[] monsters = { new Slime(new Pos(5, 3)), new Ghost(new Pos(3, 3)) };
        for (Monster m : monsters) {
            m.pos = m.next(hero);
            System.out.println(m.name + " (" + m.pos.x() + ", " + m.pos.y() + ")");
        }
    }
}
