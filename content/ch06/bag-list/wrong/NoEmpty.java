// expect: test

import java.util.List;

public class Main {
    static void show(List<String> bag) {
        for (int i = 0; i < bag.size(); i++) {
            System.out.println((i + 1) + ". " + bag.get(i));
        }
    }

    public static void main(String[] args) {
        show(List.of("薬", "金貨", "剣"));
        show(List.of());
    }
}
