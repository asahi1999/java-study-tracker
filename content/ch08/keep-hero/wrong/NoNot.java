// expect: test
import java.util.ArrayList;
import java.util.List;
import java.util.Scanner;

record Log(String hero, String monster, int score) {
}

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String name = sc.nextLine();
        List<Log> logs = new ArrayList<>(List.of(
                new Log("ユウ", "スライム", 30),
                new Log("ミナ", "ゴブリン", 80),
                new Log("ケン", "コウモリ", 40),
                new Log("ユウ", "ゴースト", 90),
                new Log("ミナ", "スライム", 50)));
        logs.removeIf(l -> l.hero().equals(name));
        logs.forEach(l -> System.out.println(l.hero() + " " + l.monster() + " " + l.score() + "点"));
    }
}
