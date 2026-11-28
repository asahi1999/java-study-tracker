record Pos(int x, int y) {
}

public class Main {
    public static void main(String[] args) {
        Pos hero = new Pos(1, 1);
        Pos slime = new Pos(5, 3);
        System.out.println(hero);
        System.out.println(slime.x() + ", " + slime.y());
        Pos next = new Pos(hero.x() + 1, hero.y());
        System.out.println(next);
        System.out.println(next.equals(new Pos(2, 1)));
    }
}
