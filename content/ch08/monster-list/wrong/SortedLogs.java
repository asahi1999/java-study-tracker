// expect: exception java.lang.ClassCastException
import java.util.List;
import java.util.Scanner;
import java.util.stream.Collectors;

record Log(String hero, String monster, int score) {
}

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String name = sc.nextLine();
        List<Log> logs = List.of(
                new Log("ユウ", "スライム", 30),
                new Log("ミナ", "ゴブリン", 80),
                new Log("ユウ", "ゴブリン", 60),
                new Log("ユウ", "スライム", 50),
                new Log("ミナ", "コウモリ", 40),
                new Log("ユウ", "コウモリ", 70),
                new Log("ケン", "ゴースト", 90));
        String text = logs.stream()
                .filter(l -> l.hero().equals(name))
                .sorted().map(Log::monster).distinct()
                .collect(Collectors.joining(", "));
        System.out.println(name + " が倒した魔物: " + text);
    }
}
