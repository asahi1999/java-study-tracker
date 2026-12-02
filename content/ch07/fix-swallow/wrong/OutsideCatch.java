// expect: test
public class Main {
    public static void main(String[] args) {
        String[] save = { "30", "12O", "50", "x" };
        int gold = 0;
        for (int i = 0; i < save.length; i++) {
            try {
                gold += Integer.parseInt(save[i]);
            } catch (NumberFormatException e) {
            }
            System.out.println((i + 1) + "行目は読めない: " + save[i]);
        }
        System.out.println("金貨 " + gold);
    }
}
