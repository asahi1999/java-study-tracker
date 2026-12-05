// expect: test
class BrokenSaveException extends Exception {
    int lineNo;
    String line;

    BrokenSaveException(int lineNo, String line) {
        this.lineNo = lineNo;
        this.line = line;
    }
}

public class Main {
    static int readValue(String line, int lineNo) throws BrokenSaveException {
        String[] parts = line.split("=");
        if (parts.length != 2) {
            throw new BrokenSaveException(lineNo, parts[0]);
        }
        try {
            return Integer.parseInt(parts[1]);
        } catch (NumberFormatException e) {
            throw new BrokenSaveException(lineNo, parts[0]);
        }
    }

    public static void main(String[] args) {
        try {
            System.out.println(readValue("hp=30", 1));
            System.out.println(readValue("gold=12O", 2));
            System.out.println(readValue("x=3", 3));
        } catch (BrokenSaveException e) {
            System.out.println(e.lineNo + "行目が壊れている: " + e.line);
        }
    }
}
