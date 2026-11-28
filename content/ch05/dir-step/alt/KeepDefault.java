enum Dir {
    UP, RIGHT, DOWN, LEFT
}

record Pos(int x, int y) {
    Pos move(Dir d) {
        return switch (d) {
            case UP -> new Pos(x, y - 1);
            case DOWN -> new Pos(x, y + 1);
            case RIGHT -> new Pos(x() + 1, y());
            case LEFT -> new Pos(x() - 1, y());
            default -> this;
        };
    }
}

public class Main {
    static String at(Pos p) {
        return "(" + p.x() + ", " + p.y() + ")";
    }

    public static void main(String[] args) {
        Pos hero = new Pos(1, 1);
        Dir[] route = { Dir.RIGHT, Dir.RIGHT, Dir.DOWN, Dir.DOWN, Dir.RIGHT, Dir.LEFT };
        for (Dir d : route) {
            hero = hero.move(d);
            System.out.println(d + " " + at(hero));
        }
    }
}
