// expect: test
import java.util.Map;
import java.util.TreeMap;

class BrokenSaveException extends Exception {
    int lineNo;
    String line;

    BrokenSaveException(int lineNo, String line) {
        this.lineNo = lineNo;
        this.line = line;
    }
}

record SaveLine(String key, int value) {
}

public class Main {
    //@fold 1行を読む readLine（読むだけ）
    static SaveLine readLine(String line, int lineNo) throws BrokenSaveException {
        String[] parts = line.split("=");
        if (parts.length != 2) {
            throw new BrokenSaveException(lineNo, line);
        }
        try {
            return new SaveLine(parts[0], Integer.parseInt(parts[1]));
        } catch (NumberFormatException e) {
            throw new BrokenSaveException(lineNo, line);
        }
    }
    //@end

    static Map<String, Integer> load(String[] save) {
        Map<String, Integer> data = new TreeMap<>();
        for (int i = 0; i < save.length; i++) {
            try {
                SaveLine s = readLine(save[i], i);
                data.put(s.key(), s.value());
            } catch (BrokenSaveException e) {
                System.out.println(e.lineNo + "行目が壊れている: " + e.line);
            }
        }
        return data;
    }

    public static void main(String[] args) {
        String[] save = { "hp=25", "gold=12O", "x=3", "y" };
        Map<String, Integer> data = load(save);
        System.out.println("読めた " + data.size() + " / " + save.length + " 行");
        System.out.println("HP " + data.getOrDefault("hp", 30) + " 金貨 " + data.getOrDefault("gold", 0)
                + " 位置 (" + data.getOrDefault("x", 1) + ", " + data.getOrDefault("y", 1) + ")");
    }
}
