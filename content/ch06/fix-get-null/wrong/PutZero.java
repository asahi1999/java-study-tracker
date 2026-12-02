// expect: test

import java.util.Map;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> bag = new TreeMap<>();
        bag.put("薬", 2);
        bag.put("金貨", 30);
        String[] wants = { "薬", "鍵", "金貨" };
        for (String name : wants) {
            if (!bag.containsKey(name)) {
                bag.put(name, 0);
            }
            int n = bag.get(name);
            System.out.println(name + " " + n + " 個");
        }
        System.out.println(bag);
    }
}
