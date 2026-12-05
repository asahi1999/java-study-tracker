import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

record Log(String hero, String monster, int score) {
}

public class Main {
    public static void main(String[] args) {
        List<Log> logs = List.of(
                new Log("ユウ", "スライム", 30),
                new Log("ミナ", "ゴブリン", 80),
                new Log("ユウ", "コウモリ", 60),
                new Log("ケン", "スライム", 40),
                new Log("ミナ", "ゴースト", 70));
        List<String> names = logs.stream()
                .filter(l -> l.score() >= 60)
                .map(Log::hero)
                .toList();
        IntStream.range(0, names.size()).forEach(i -> System.out.println(i + "番 " + names.get(i)));
        System.out.println(logs.stream().filter(l -> l.score() < 50).count() + " 件");
        System.out.println(logs.stream().map(Log::monster).collect(Collectors.joining(" / ")));
        System.out.println(logs.stream().anyMatch(l -> l.score() >= 80));
    }
}
