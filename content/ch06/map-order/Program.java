import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        String[] met = { "スライム", "コウモリ", "スライム", "ゴブリン" };
        Map<String, Integer> tree = new TreeMap<>();
        Map<String, Integer> linked = new LinkedHashMap<>();
        for (String name : met) {
            tree.put(name, tree.getOrDefault(name, 0) + 1);
            linked.put(name, linked.getOrDefault(name, 0) + 1);
        }
        System.out.println(tree);
        System.out.println(linked);
    }
}
