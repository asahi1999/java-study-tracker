import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> bag = new ArrayList<>();
        bag.add("薬");
        bag.add("剣");
        bag.add("薬");
        bag.remove(0);
        bag.set(1, "盾");
        System.out.println(bag);
        System.out.println(bag.indexOf("薬"));
        System.out.println(bag.contains("剣"));
    }
}
