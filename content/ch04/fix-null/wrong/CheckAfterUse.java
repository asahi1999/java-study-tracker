// expect: exception java.lang.NullPointerException
class Monster {
    String name;
    int hp;

    Monster(String name, int hp) {
        this.name = name;
        this.hp = hp;
    }
}

public class Main {
    public static void main(String[] args) {
        Monster[] rooms = new Monster[3];
        rooms[0] = new Monster("スライム", 12);
        rooms[2] = new Monster("コウモリ", 6);
        for (int i = 0; i < rooms.length; i++) {
            Monster m = rooms[i];
            System.out.println("部屋" + i + ": " + m.name + " HP " + m.hp);
            if (m == null) {
                System.out.println("部屋" + i + ": だれもいない");
            }
        }
    }
}
