import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> bag = new ArrayList<>();
        bag.add("薬");
        bag.add("金貨");
        bag.add("薬");
        System.out.println(bag);
        System.out.println(bag.size() + " 個");
        System.out.println(bag.get(1));
        for (String item : bag) {
            System.out.println("- " + item);
        }
    }
}
