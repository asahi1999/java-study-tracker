import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

class Potion {
    int heal;

    Potion(int heal) {
        this.heal = heal;
    }

    @Override
    public boolean equals(Object o) {
        if (o instanceof Potion other) {
            return heal == other.heal;
        }
        return false;
    }

    @Override
    public int hashCode() {
        return Objects.hash(heal);
    }
}

public class Main {
    public static void main(String[] args) {
        List<Potion> bag = new ArrayList<>();
        bag.add(new Potion(30));
        Potion p = new Potion(30);
        System.out.println(bag.get(0) == p);
        System.out.println(bag.get(0).equals(p));
        System.out.println(bag.contains(p));
        System.out.println(bag.indexOf(new Potion(50)));
    }
}
