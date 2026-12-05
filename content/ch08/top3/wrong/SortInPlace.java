// expect: test
import java.util.Comparator;
import java.util.List;
import java.util.stream.IntStream;

record Log(String hero, String monster, int score) {
}

public class Main {
    static List<Log> top3(List<Log> logs) {
        logs.sort(Comparator.comparingInt(Log::score).reversed().thenComparing(Log::hero)); return logs.stream().limit(3).toList();
    }

    public static void main(String[] args) {
        List<Log> logs = List.of(
                new Log("ユウ", "スライム", 30),
                new Log("ミナ", "ゴブリン", 80),
                new Log("ケン", "コウモリ", 60),
                new Log("ユウ", "ゴースト", 90),
                new Log("ミナ", "スライム", 60),
                new Log("ケン", "ゴブリン", 40),
                new Log("ユウ", "コウモリ", 70));
        List<Log> top = top3(logs);
        System.out.println("== ランキング ==");
        IntStream.range(0, top.size()).forEach(i -> {
            Log l = top.get(i);
            System.out.println((i + 1) + "位 " + l.hero() + " " + l.score() + "点 " + l.monster());
        });
    }
}
