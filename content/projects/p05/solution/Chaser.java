// 追ってくる魔物（段階2）
public class Chaser extends Enemy {
    public Chaser(Pos pos) {
        super("チェイサー", 'C', pos);
    }

    // 勇者に1マス近づく。先に x（左右）で近づき、x がそろっているか、その先が壁なら y（上下）で近づく。
    // どちらにも動けなければ、その場にいる
    @Override
    public Pos next(Pos hero, char[][] map) {
        int dx = Integer.compare(hero.x(), pos.x());
        if (dx != 0) {
            Pos side = new Pos(pos.x() + dx, pos.y());
            if (canEnter(map, side)) {
                return side;
            }
        }
        int dy = Integer.compare(hero.y(), pos.y());
        if (dy != 0) {
            Pos vertical = new Pos(pos.x(), pos.y() + dy);
            if (canEnter(map, vertical)) {
                return vertical;
            }
        }
        return pos;
    }
}
