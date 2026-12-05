import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public class SaveGame {

    // ===== 段階1: セーブする =====

    // 勇者を、セーブデータの文字列にする（1行に「名前=値」を1つ。name・hp・gold・x・y の順。どの行も改行で終わる）
    static String toText(Player p) {
        // ここに書く
        return "";
    }

    // 勇者を file にセーブする（中身は toText の文字列）
    static void save(Path file, Player p) throws IOException {
        // ここに書く
    }

    // ===== 段階2: ロードする（段階3で、壊れた行があっても止まらないようにする） =====

    // file を読み、1行ずつ「=」で名前と値に分けて data に入れる。最後に fromMap で勇者にする
    static Player load(Path file) throws IOException {
        Map<String, String> data = new TreeMap<>();
        // ここに書く
        return fromMap(data);
    }

    // ===== 段階3: 壊れた行を見つける =====

    // 1行を「=」で [名前, 値] に分けて返す。壊れた行なら BrokenSaveException を投げる
    static String[] parseLine(String line, int lineNo) throws BrokenSaveException {
        // ここに書く
        return line.split("=");
    }

    // ===== ここから下は直さなくてよい =====

    // 読めた値から Player を作る。無い値は、はじめの値にする
    static Player fromMap(Map<String, String> data) {
        return new Player(
                data.getOrDefault("name", "アサヒ"),
                Integer.parseInt(data.getOrDefault("hp", "30")),
                Integer.parseInt(data.getOrDefault("gold", "0")),
                Integer.parseInt(data.getOrDefault("x", "1")),
                Integer.parseInt(data.getOrDefault("y", "1")));
    }

    public static void main(String[] args) throws IOException {
        Path file = Path.of("save.txt");
        Player p;
        if (Files.exists(file)) {
            p = load(file);
            System.out.println("save.txt をロードしました");
        } else {
            p = new Player("アサヒ", 30, 0, 1, 1);
            System.out.println("はじめから冒険します");
        }
        System.out.println("今の勇者: " + p);

        // 1回ぶん冒険する: 右へ1歩進み、金貨を10枚拾う
        p = new Player(p.name(), p.hp(), p.gold() + 10, p.x() + 1, p.y());
        save(file, p);
        System.out.println("右へ1歩進んで、金貨を10枚拾った");
        System.out.println("save.txt にセーブしました: " + p);
    }
}

record Player(String name, int hp, int gold, int x, int y) {
}

class BrokenSaveException extends Exception {
    int lineNo;
    String line;

    BrokenSaveException(int lineNo, String line) {
        this.lineNo = lineNo;
        this.line = line;
    }
}
