import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

class Gem {
    String color;

    Gem(String color) {
        this.color = color;
    }

    @Override
    public boolean equals(Object o) {
        if (o instanceof Gem other) {
            return color.equals(other.color);
        }
        return false;
    }

    @Override
    public int hashCode() {
        return Objects.hash(color);
    }
}

public class Main {
    public static void main(String[] args) {
        List<Gem> bag = new ArrayList<>();
        bag.add(new Gem("赤"));
        Gem red = new Gem("赤");
        System.out.println(bag.get(0) == red);
        System.out.println(bag.get(0).equals(red));
        System.out.println(bag.contains(red));
        System.out.println(bag.indexOf(new Gem("青")));
    }
}
