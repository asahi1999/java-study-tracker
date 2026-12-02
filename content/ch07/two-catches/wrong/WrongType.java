// expect: exception java.lang.ArrayIndexOutOfBoundsException
public class Main {
    public static void main(String[] args) {
        String[] save = { "hp=30", "gold", "x=3", "y=1O" };
        for (String line : save) {
            try {
                String[] parts = line.split("=");
                int value = Integer.parseInt(parts[1]);
                System.out.println(parts[0] + " は " + value);
            } catch (NumberFormatException e) {
                System.out.println(line + " … 数字じゃない");
            } catch (ArithmeticException e) {
                System.out.println(line + " … = が無い");
            }
        }
    }
}
