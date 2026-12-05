// 追ってくる魔物（段階2）
public class Chaser extends Enemy {
    // 位置 pos だけを受け取る。名前は「チェイサー」、マップの文字は C
    public Chaser(Pos pos) {
        super("？", '?', pos); // ここを書きかえる
    }

    // 勇者に1マス近づく。先に x（左右）で近づき、x がそろっているか、その先が壁なら y（上下）で近づく。
    // どちらにも動けなければ、その場にいる
    @Override
    public Pos next(Pos hero, char[][] map) {
        return pos; // ここを書きかえる
    }
}
