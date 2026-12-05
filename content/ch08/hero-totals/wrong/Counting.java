// expect: compile
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

record Log(String hero, String monster, int score) {
}

public class Main {
    static Map<String, Integer> totals(List<Log> logs) {
        return logs.stream().filter(l -> l.score() > 0).collect(Collectors.groupingBy(Log::hero, TreeMap::new, Collectors.counting()));
    }

    public static void main(String[] args) {
        List<Log> logs = List.of(
                new Log("ユウ", "スライム", 30),
                new Log("ミナ", "ゴブリン", 80),
                new Log("ケン", "コウモリ", 0),
                new Log("ユウ", "ゴースト", 60),
                new Log("ミナ", "スライム", 50),
                new Log("ユウ", "コウモリ", 0));
        for (Map.Entry<String, Integer> e : totals(logs).entrySet()) {
            System.out.println(e.getKey() + " " + e.getValue() + "点");
        }
    }
}
