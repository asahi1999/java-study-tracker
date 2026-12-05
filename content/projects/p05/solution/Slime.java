// 動かない魔物（段階1）
public class Slime extends Enemy {
    public Slime(Pos pos) {
        super("スライム", 'S', pos);
    }

    // スライムは動かない。いつも今の位置を返す
    @Override
    public Pos next(Pos hero, char[][] map) {
        return pos;
    }
}
