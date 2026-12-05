import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> scores = new ArrayList<>(List.of(30, 0, 80, 50, 0, 20));
        scores.removeIf(s -> s < 30);
        scores.forEach(s -> System.out.println(s + "点"));
        System.out.println(scores.size() + " 件");
    }
}
