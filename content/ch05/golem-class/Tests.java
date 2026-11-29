final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        check("name は ゴーレム", () -> new Golem(new Pos(3, 1)).name, "ゴーレム");
        check("mark は O", () -> new Golem(new Pos(3, 1)).mark, 'O');
        check("pos は作ったときの位置 (3, 1)", () -> new Golem(new Pos(3, 1)).pos, new Pos(3, 1));
        check("next: (3, 1) から (3, 2) へ", () -> new Golem(new Pos(3, 1)).next(new Pos(1, 1)), new Pos(3, 2));
        check("next: 勇者が (7, 3) でも、(6, 2) から (6, 3) へ", () -> new Golem(new Pos(6, 2)).next(new Pos(7, 3)), new Pos(6, 3));
        check("next: 勇者が上にいても、(2, 2) から (2, 3) へ", () -> new Golem(new Pos(2, 2)).next(new Pos(2, 1)), new Pos(2, 3));
    }
}
