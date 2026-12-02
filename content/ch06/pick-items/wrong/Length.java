// expect: compile cannot-find-symbol

import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        String floor = "#.!.$$.!.#";
        List<String> bag = new ArrayList<>();
        for (int x = 1; x < floor.length() - 1; x++) {
            char c = floor.charAt(x);
            if (c == '!') {
                bag.add("薬");
            } else if (c == '$') {
                bag.add("金貨");
            }
        }
        System.out.println(bag);
        System.out.println("持ち物 " + bag.length() + " 個");
    }
}
