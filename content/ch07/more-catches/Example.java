public class Main {
    public static void main(String[] args) {
        String[] party = { "3", "0", "x" };
        for (String text : party) {
            try {
                int n = Integer.parseInt(text);
                System.out.println(text + "人なら1人 " + 120 / n + " 枚");
            } catch (NumberFormatException e) {
                System.out.println(text + " は数字じゃない");
            } catch (ArithmeticException e) {
                System.out.println("0人では分けられない");
            } finally {
                System.out.println("--");
            }
        }
    }
}
