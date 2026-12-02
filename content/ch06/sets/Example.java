import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        List<String> met = List.of("ミミック", "スライム", "ミミック", "ゴースト");
        Set<String> dex = new TreeSet<>();
        for (String name : met) {
            boolean added = dex.add(name);
            System.out.println(name + " " + added);
        }
        System.out.println(dex + " " + dex.size() + " 種");

        List<Integer> hp = new ArrayList<>(List.of(12, 25, 8));
        Collections.sort(hp);
        System.out.println(hp);
        System.out.println(Collections.max(hp));
    }
}
