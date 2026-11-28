enum Dir {
    UP, RIGHT, DOWN, LEFT
}

public class Main {
    static Dir turnRight(Dir d) {
        Dir[] all = Dir.values();
        return all[(d.ordinal() + 1) % all.length];
    }

    public static void main(String[] args) {
        Dir d = Dir.DOWN;
        System.out.println(d.ordinal());
        d = turnRight(d);
        System.out.println(d);
        d = turnRight(d);
        System.out.println(d);
    }
}
