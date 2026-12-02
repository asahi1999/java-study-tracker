// expect: compile

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

class Item {
    String name;
    int power;

    Item(String name, int power) {
        this.name = name;
        this.power = power;
    }

    @Override
    boolean equals(Object o) {
        if (o instanceof Item other) {
            return name.equals(other.name) && power == other.power;
        }
        return false;
    }

    @Override
    public int hashCode() {
        return Objects.hash(name, power);
    }

    @Override
    public String toString() {
        return name + "(" + power + ")";
    }
}

public class Main {
    public static void main(String[] args) {
        List<Item> bag = new ArrayList<>();
        bag.add(new Item("薬", 10));
        bag.add(new Item("剣", 5));
        bag.add(new Item("鍵", 0));

        if (bag.contains(new Item("鍵", 0))) {
            System.out.println("扉が開いた");
        } else {
            System.out.println("鍵が無い");
        }
        bag.remove(new Item("薬", 10));
        System.out.println(bag);
        System.out.println(bag.contains(new Item("剣", 9)));
    }
}
