//@fold Pos・Monster・Slime（読むだけ）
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
//@end

class Bat extends Monster {
    Bat(Pos pos) {
        super("コウモリ", 'B', pos);
    }

    @Override
    Pos next(Pos hero) {
        return pos; //@write
    }
}

public class Main {
    static String at(Pos p) {
        return "(" + p.x() + ", " + p.y() + ")";
    }

    public static void main(String[] args) {
        Pos hero = new Pos(1, 1);
        Monster[] monsters = { new Slime(new Pos(5, 3)), new Bat(new Pos(2, 1)) };
        for (int turn = 1; turn <= 2; turn++) {
            System.out.println("ターン " + turn);
            for (Monster m : monsters) {
                m.pos = m.next(hero);
                System.out.println(m.name + " " + at(m.pos));
            }
        }
    }
}
