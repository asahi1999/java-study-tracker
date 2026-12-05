// 魔物の親クラス（読むだけ）。第5章の Monster と同じ役目
public abstract class Enemy {
    protected String name;
    protected char mark;
    protected Pos pos;

    protected Enemy(String name, char mark, Pos pos) {
        this.name = name;
        this.mark = mark;
        this.pos = pos;
    }

    public char getMark() {
        return mark;
    }

    public Pos getPos() {
        return pos;
    }

    // 次のターンにいる位置を返す。動き方は、子のクラスが決める。
    // hero は勇者の位置、map は壁 # を調べるためのマップ（書きかえない）
    public abstract Pos next(Pos hero, char[][] map);

    // 1ターン動く（next が返した位置に移る）
    public void move(Pos hero, char[][] map) {
        pos = next(hero, map);
    }

    // マス p に入れるか（壁 # でなければ入れる）
    protected boolean canEnter(char[][] map, Pos p) {
        return map[p.y()][p.x()] != '#';
    }

    // 「スライム S (3, 3)」の形
    @Override
    public String toString() {
        return name + " " + mark + " " + pos;
    }
}
