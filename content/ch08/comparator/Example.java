import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

record Log(String hero, String monster, int score) {
}

public class Main {
    public static void main(String[] args) {
        List<Log> logs = new ArrayList<>(List.of(
                new Log("ユウ", "スライム", 30),
                new Log("ミナ", "ゴブリン", 80),
                new Log("ユウ", "コウモリ", 60),
                new Log("ケン", "スライム", 40)));
        logs.sort(Comparator.comparing(Log::hero).thenComparing(Log::monster));
        logs.forEach(System.out::println);
        System.out.println("--");
        logs.sort(Comparator.comparingInt(Log::score).reversed());
        logs.forEach(l -> System.out.println(l.score() + " " + l.hero()));
    }
}
