// 決まった道を巡回する魔物（読むだけ）。route の文字（R・L・U・D）を順に1つずつ進み、最後まで行ったら最初に戻る。
// 行き先が壁なら、そのターンはその場で待つ
public class Bat extends Enemy {
    private String route;
    private int index;

    public Bat(Pos pos, String route) {
        super("コウモリ", 'B', pos);
        this.route = route;
    }

    @Override
    public Pos next(Pos hero, char[][] map) {
        char move = route.charAt(index);
        index = (index + 1) % route.length();
        Pos to = switch (move) {
            case 'R' -> new Pos(pos.x() + 1, pos.y());
            case 'L' -> new Pos(pos.x() - 1, pos.y());
            case 'U' -> new Pos(pos.x(), pos.y() - 1);
            default -> new Pos(pos.x(), pos.y() + 1);
        };
        if (canEnter(map, to)) {
            return to;
        }
        return pos;
    }
}
