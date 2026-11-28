enum Dir {
    UP, RIGHT, DOWN, LEFT
}

public class Main {
    static char arrow(Dir d) {
        return switch (d) {
            case UP -> '^';
            case RIGHT -> '>';
            case DOWN -> 'v';
            case LEFT -> '<';
        };
    }

    public static void main(String[] args) {
        Dir d = Dir.RIGHT;
        System.out.println(d);
        System.out.println(d == Dir.RIGHT);
        for (Dir each : Dir.values()) {
            System.out.println(each.ordinal() + " " + each.name() + " " + arrow(each));
        }
    }
}
