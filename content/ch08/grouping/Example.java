import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

record Log(String hero, String monster, int score) {
}

public class Main {
    public static void main(String[] args) {
        List<Log> logs = List.of(
                new Log("ユウ", "スライム", 30),
                new Log("ミナ", "ゴブリン", 80),
                new Log("ユウ", "コウモリ", 60),
                new Log("ケン", "スライム", 40),
                new Log("ミナ", "スライム", 50));
        Map<String, Long> counts = logs.stream()
                .collect(Collectors.groupingBy(Log::monster, TreeMap::new, Collectors.counting()));
        System.out.println(counts);
        for (Map.Entry<String, Long> e : counts.entrySet()) {
            System.out.println(e.getKey() + " " + e.getValue() + "回");
        }
    }
}
