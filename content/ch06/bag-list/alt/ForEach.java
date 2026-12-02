import java.util.List;

public class Main {
    static void show(List<String> bag) {
        if (bag.isEmpty()) {
            System.out.println("持ち物なし");
            return;
        }
        int no = 1;
        for (String item : bag) {
            System.out.println(no + ". " + item);
            no++;
        }
    }

    public static void main(String[] args) {
        show(List.of("薬", "金貨", "剣"));
        show(List.of());
    }
}
