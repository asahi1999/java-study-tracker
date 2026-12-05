// expect: test
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

record Log(String hero, String monster, int score) {
}

public class Main {
    static void sortRanking(List<Log> logs) {
        logs.sort(Comparator.comparingInt(Log::score).thenComparing(Log::hero).reversed());
    }

    public static void main(String[] args) {
        List<Log> logs = new ArrayList<>(List.of(
                new Log("ユウ", "スライム", 50),
                new Log("ミナ", "コウモリ", 30),
                new Log("ケン", "ゴブリン", 50),
                new Log("ユウ", "ゴースト", 90),
                new Log("ミナ", "スライム", 50)));
        sortRanking(logs);
        logs.forEach(l -> System.out.println(l.score() + "点 " + l.hero() + " " + l.monster()));
    }
}
