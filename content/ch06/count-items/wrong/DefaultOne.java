// expect: test

import java.util.Map;
import java.util.Scanner;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String[] picked = sc.nextLine().split(" ");
        Map<String, Integer> counts = new TreeMap<>();
        for (String item : picked) {
            counts.put(item, counts.getOrDefault(item, 1) + 1);
        }
        for (Map.Entry<String, Integer> e : counts.entrySet()) {
            System.out.println(e.getKey() + " x" + e.getValue());
        }
    }
}
