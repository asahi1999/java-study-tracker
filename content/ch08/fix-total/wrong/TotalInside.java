// expect: compile cannot-find-symbol
import java.util.List;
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
                new Log("ユウ", "コウモリ", 60),
                new Log("ケン", "スライム", 40),
                new Log("ミナ", "ゴースト", 70),
                new Log("ユウ", "ゴブリン", 80));
        logs.forEach(l -> {
            int total = 0;
            if (l.hero().equals(name)) {
                total += l.score();
            }
        });
        System.out.println(name + " の合計 " + total + "点");
    }
}
