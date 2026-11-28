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
        Monster[] monsters = {
            new Slime(new Pos(2, 3)),
            new Bat(new Pos(2, 1)),
            new Monster("石像", 'M', new Pos(6, 2))
        };
        for (int turn = 1; turn <= 2; turn++) {
            for (Monster m : monsters) {
                m.pos = m.next(hero);
            }
        }
        for (Monster m : monsters) {
            System.out.println(m.name + " x=" + m.pos.x());
        }
    }
}
