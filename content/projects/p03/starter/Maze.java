// 第3章の手元課題: 迷路を歩く
// 段階ごとに、下のメソッドの中身を書きます（今は仮の値を返しています）

// ---- 段階1: マップを読みこんで描く ----

// rows（1行ずつの文字列）を、char の2次元配列にして返す
char[][] load(String[] rows) {
    return new char[0][]; // ここを書きかえる
}

// マップを1行ずつ出す
void draw(char[][] map) {
    // ここに書く
}

// マップの中から文字 c のマスを探して、{x, y} を返す。無ければ {-1, -1}
int[] find(char[][] map, char c) {
    return new int[] {-1, -1}; // ここを書きかえる
}

// ---- 段階2: 移動の文字で歩く ----

// マス (x, y) に入れるか（壁 # でなければ入れる）
boolean canMove(char[][] map, int x, int y) {
    return true; // ここを書きかえる
}

// 勇者 @ を、移動の文字 move（R・L・U・D）の向きに1マス動かす。動けたら true、壁なら動かずに false
boolean step(char[][] map, char move) {
    return false; // ここを書きかえる
}

// 移動の文字で、x がいくつ変わるか（読むだけ）
int dx(char move) {
    return switch (move) {
        case 'R' -> 1;
        case 'L' -> -1;
        default -> 0;
    };
}

// 移動の文字で、y がいくつ変わるか（読むだけ）
int dy(char move) {
    return switch (move) {
        case 'D' -> 1;
        case 'U' -> -1;
        default -> 0;
    };
}

// ---- 段階3: ゴールをめざす ----

// moves を1文字ずつ歩く。ゴール > に着いたら、そこで止めて「N 歩でゴール！」を返す。
// 最後まで歩いても着かなければ「ゴールに着かなかった（N 歩）」を返す。N は動けた歩数
String play(char[][] map, String moves) {
    return ""; // ここを書きかえる
}

// 動かすところ。ターミナルで java Maze.java と打つと動く（判定には使わないので、自由に変えて試せる）
void main() {
    String[] rows = {
        "###########",
        "#@..#.....#",
        "#.#.#.###.#",
        "#.#...#...#",
        "#.#####.#.#",
        "#.......#>#",
        "###########"
    };
    char[][] map = load(rows);
    draw(map);
    String moves = "RRRLLDDDDRRRRRRRUURRDD";
    System.out.println("移動: " + moves);
    System.out.println(play(map, moves));
    draw(map);
}
