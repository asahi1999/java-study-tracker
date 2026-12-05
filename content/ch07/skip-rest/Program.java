public class Main {
    public static void main(String[] args) {
        String[] save = { "10", "2O", "5" };
        int total = 0;
        for (String text : save) {
            try {
                System.out.println("読む " + text);
                total += Integer.parseInt(text);
                System.out.println("足した");
            } catch (NumberFormatException e) {
                System.out.println("壊れている");
            }
        }
        System.out.println("合計 " + total);
    }
}
