// expect: compile incompatible-types
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Scanner;

record Log(String hero, String monster, int score) {
}

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String name = sc.nextLine();
        List<Log> logs = List.of(
                new Log("ユウ", "スライム", 30),
                new Log("ミナ", "ゴブリン", 80),
                new Log("ユウ", "ゴースト", 90),
                new Log("ケン", "スライム", 40),
                new Log("ミナ", "コウモリ", 50),
                new Log("ユウ", "コウモリ", 60));
        Optional<Log> best = logs.stream()
                .filter(l -> l.hero().equals(name))
                .sorted(Comparator.comparingInt(Log::score).reversed())
                .findFirst();
        String text = best.map(l -> l.monster() + " " + l.score() + "点");
        System.out.println(name + " の最高記録: " + text);
    }
}
