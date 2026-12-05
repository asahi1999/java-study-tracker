// expect: exception java.lang.NumberFormatException
public class Main {
    public static void main(String[] args) {
        String[] save = { "30", "12O", "50", "x" };
        int gold = 0;
        for (int i = 0; i < save.length; i++) {
            gold += Integer.parseInt(save[i]);
        }
        System.out.println("金貨 " + gold);
    }
}
