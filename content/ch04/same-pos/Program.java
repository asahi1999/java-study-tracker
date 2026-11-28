record Pos(int x, int y) {
}

public class Main {
    public static void main(String[] args) {
        Pos stairs = new Pos(7, 3);
        Pos hero = new Pos(7, 3);
        Pos goal = stairs;
        System.out.println(hero == stairs);
        System.out.println(hero.equals(stairs));
        System.out.println(goal == stairs);
    }
}
