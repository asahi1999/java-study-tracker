// expect: compile
record Pos(int x, int y) {
}

sealed interface Action permits Move, Attack, Wait {
}

record Move(Pos to) implements Action {
}

record Attack(String target, int damage) implements Action {
}

record Wait() implements Action {
}

public class Main {
    static String describe(Action a) {
        return switch (a) {
            case Move(Pos to) -> "(" + to.x() + ", " + to.y() + ") へ動いた";
            case Attack(int damage, String target) -> target + "に " + damage + " のダメージ";
            case Wait w -> "じっとしている";
        };
    }

    public static void main(String[] args) {
        Action[] log = {
            new Wait(),
            new Move(new Pos(2, 1)),
            new Attack("ユウ", 3),
            new Move(new Pos(1, 1)),
            new Attack("ユウ", 5)
        };
        for (int i = 0; i < log.length; i++) {
            System.out.println((i + 1) + ": " + describe(log[i]));
        }
    }
}
