// 動かない魔物（段階1）
public class Slime extends Enemy {
    // 位置 pos だけを受け取る。名前は「スライム」、マップの文字は S
    public Slime(Pos pos) {
        super("？", '?', pos); // ここを書きかえる
    }

    // スライムは動かない。勇者がどこにいても、今の位置を返す
    @Override
    public Pos next(Pos hero, char[][] map) {
        return null; // ここを書きかえる
    }
}
