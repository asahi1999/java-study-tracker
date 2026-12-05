import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

record Log(String hero, String monster, int score) {
}

public class Main {
    public static void main(String[] args) {
        List<Log> logs = List.of(
                new Log("ユウ", "コウモリ", 60),
                new Log("ミナ", "ゴブリン", 80),
                new Log("ケン", "スライム", 40),
                new Log("ユウ", "スライム", 30),
                new Log("ミナ", "スライム", 50),
                new Log("ユウ", "ゴースト", 90));
        Map<String, Long> counts = logs.stream()
                .filter(l -> l.score() >= 50)
                .collect(Collectors.groupingBy(Log::hero, TreeMap::new, Collectors.counting()));
        System.out.println(counts);
        System.out.println(counts.containsKey("ケン"));
    }
}
