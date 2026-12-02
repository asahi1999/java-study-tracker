import java.util.ArrayList;
import java.util.List;

record Pos(int x, int y) {
}

class Key {
    String color;

    Key(String color) {
        this.color = color;
    }
}

public class Main {
    public static void main(String[] args) {
        List<Pos> visited = new ArrayList<>();
        visited.add(new Pos(1, 1));
        List<Key> keys = new ArrayList<>();
        keys.add(new Key("青"));

        System.out.println(visited.contains(new Pos(1, 1)));
        System.out.println(keys.contains(new Key("青")));
        keys.remove(new Key("青"));
        System.out.println(keys.size());
    }
}
