// expect: exception java.lang.IllegalArgumentException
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
                new Log("ミナ", "ゴブリン", 50),
                new Log("ユウ", "コウモリ", 20),
                new Log("ケン", "スライム", 40),
                new Log("ミナ", "スライム", 20),
                new Log("ユウ", "ゴースト", 70),
                new Log("ケン", "ゴブリン", 30),
                new Log("ミナ", "コウモリ", 10));
        Map<String, Integer> totals = logs.stream().collect(Collectors.groupingBy(Log::hero, TreeMap::new, Collectors.summingInt(Log::score)));
        System.out.println("== 魔物ごとの点数 ==");
        for (Map.Entry<String, Integer> e : totals.entrySet()) {
            int full = e.getValue() / 10;
            System.out.println(e.getKey() + " [" + "=".repeat(full) + "-".repeat(10 - full) + "] " + e.getValue());
        }
    }
}
