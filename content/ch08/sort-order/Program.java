import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

record Log(String hero, String monster, int score) {
}

public class Main {
    public static void main(String[] args) {
        List<Log> logs = new ArrayList<>(List.of(
                new Log("ユウ", "スライム", 50),
                new Log("ミナ", "コウモリ", 70),
                new Log("ケン", "ゴブリン", 50),
                new Log("ミナ", "スライム", 30)));
        logs.sort(Comparator.comparingInt(Log::score).thenComparing(Log::hero).reversed());
        logs.forEach(l -> System.out.println(l.score() + " " + l.hero()));
    }
}
