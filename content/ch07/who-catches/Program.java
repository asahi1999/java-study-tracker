public class Main {
    static int load(String[] save) {
        int total = 0;
        for (String text : save) {
            total += Integer.parseInt(text);
            System.out.println("足した " + text);
        }
        return total;
    }

    public static void main(String[] args) {
        String[] save = { "10", "2O", "5" };
        try {
            System.out.println("合計 " + load(save));
        } catch (NumberFormatException e) {
            System.out.println("ロードできない");
        }
        System.out.println("おわり");
    }
}
