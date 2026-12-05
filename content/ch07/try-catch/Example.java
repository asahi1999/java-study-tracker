public class Main {
    public static void main(String[] args) {
        String[] texts = { "30", "12O", "7" };
        for (String text : texts) {
            try {
                int n = Integer.parseInt(text);
                System.out.println(text + " を2倍すると " + n * 2);
            } catch (NumberFormatException e) {
                System.out.println(text + " は読めない（" + e.getClass().getSimpleName() + "）");
            }
        }
        System.out.println("最後まで動いた");
    }
}
