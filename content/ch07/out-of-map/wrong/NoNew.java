// expect: compile cannot-find-symbol
class BrokenSaveException extends Exception {
    int lineNo;
    String line;

    BrokenSaveException(int lineNo, String line) {
        this.lineNo = lineNo;
        this.line = line;
    }
}

public class Main {
    static int readX(String line, int lineNo) throws BrokenSaveException {
        int x = Integer.parseInt(line.split("=")[1]);
        if (x < 0 || x > 8) {
            throw BrokenSaveException(lineNo, line);
        }
        return x;
    }

    public static void main(String[] args) {
        String[] save = { "x=3", "x=12", "x=-1", "x=8" };
        for (int i = 0; i < save.length; i++) {
            try {
                System.out.println("x は " + readX(save[i], i + 1));
            } catch (BrokenSaveException e) {
                System.out.println(e.lineNo + "行目はマップの外: " + e.line);
            }
        }
    }
}
