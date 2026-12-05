import java.util.List;

record Log(String hero, String monster, int score) {
}

public class Main {
    public static void main(String[] args) {
        List<Log> logs = List.of(
                new Log("ユウ", "スライム", 30),
                new Log("ミナ", "ゴブリン", 80),
                new Log("ユウ", "コウモリ", 60),
                new Log("ケン", "スライム", 90),
                new Log("ミナ", "スライム", 50));
        List<String> monsters = logs.stream()
                .filter(l -> l.score() >= 50)
                .map(Log::monster)
                .distinct()
                .limit(2)
                .toList();
        System.out.println(monsters);
        System.out.println(logs.stream().filter(l -> l.monster().equals("スライム")).count());
    }
}
