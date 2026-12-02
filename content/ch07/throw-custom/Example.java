class BrokenSaveException extends Exception {
    int lineNo;

    BrokenSaveException(int lineNo) {
        this.lineNo = lineNo;
    }
}

public class Main {
    static int readHp(String text, int lineNo) throws BrokenSaveException {
        int hp = Integer.parseInt(text);
        if (hp < 0) {
            throw new BrokenSaveException(lineNo);
        }
        return hp;
    }

    public static void main(String[] args) {
        try {
            System.out.println("HP " + readHp("30", 1));
            System.out.println("HP " + readHp("-5", 2));
            System.out.println("HP " + readHp("20", 3));
        } catch (BrokenSaveException e) {
            System.out.println(e.lineNo + "行目の HP がおかしい");
        }
    }
}
