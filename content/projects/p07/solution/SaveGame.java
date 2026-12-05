import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public class SaveGame {

    // ===== 段階1: セーブする =====

    static String toText(Player p) {
        return "name=" + p.name() + "\n"
                + "hp=" + p.hp() + "\n"
                + "gold=" + p.gold() + "\n"
                + "x=" + p.x() + "\n"
                + "y=" + p.y() + "\n";
    }

    static void save(Path file, Player p) throws IOException {
        Files.writeString(file, toText(p));
    }

    // ===== 段階2: ロードする（段階3で、壊れた行があっても止まらないようにする） =====

    static Player load(Path file) throws IOException {
        List<String> lines = Files.readAllLines(file);
        Map<String, String> data = new TreeMap<>();
        for (int i = 0; i < lines.size(); i++) {
            try {
                String[] kv = parseLine(lines.get(i), i + 1);
                data.put(kv[0], kv[1]);
            } catch (BrokenSaveException e) {
                System.out.println(e.lineNo + "行目が壊れている: " + e.line);
            }
        }
        return fromMap(data);
    }

    // ===== 段階3: 壊れた行を見つける =====

    static String[] parseLine(String line, int lineNo) throws BrokenSaveException {
        String[] kv = line.split("=");
        if (kv.length != 2) {
            throw new BrokenSaveException(lineNo, line);
        }
        if (!kv[0].equals("name")) {
            try {
                Integer.parseInt(kv[1]);
            } catch (NumberFormatException e) {
                throw new BrokenSaveException(lineNo, line);
            }
        }
        return kv;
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
