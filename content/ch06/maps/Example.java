import java.util.Map;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> hp = new TreeMap<>();
        hp.put("スライム", 12);
        hp.put("ミミック", 25);
        hp.put("ゴースト", 18);
        hp.put("スライム", 15);
        System.out.println(hp);
        System.out.println(hp.get("ゴースト"));
        System.out.println(hp.get("ドラゴン"));
        System.out.println(hp.getOrDefault("ドラゴン", 0));
        for (Map.Entry<String, Integer> e : hp.entrySet()) {
            System.out.println(e.getKey() + " HP " + e.getValue());
        }
    }
}
