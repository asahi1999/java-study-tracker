import java.util.ArrayList;
import java.util.List;
import java.util.function.Predicate;

record Log(String hero, String monster, int score) {
}

public class Main {
    public static void main(String[] args) {
        List<Log> logs = new ArrayList<>(List.of(
                new Log("ユウ", "スライム", 20),
                new Log("ミナ", "ゴブリン", 80),
                new Log("ユウ", "コウモリ", 60),
                new Log("ケン", "スライム", 10)));
        Predicate<Log> low = l -> l.score() < 30;
        logs.removeIf(low);
        logs.forEach(l -> System.out.println(l.hero() + " " + l.monster() + " " + l.score() + "点"));
        System.out.println("残り " + logs.size() + " 件");
    }
}
