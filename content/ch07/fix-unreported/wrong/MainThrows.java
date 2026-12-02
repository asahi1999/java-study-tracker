// expect: exception BrokenSaveException
import java.util.Scanner;

class BrokenSaveException extends Exception {
}

class Hero {
    int hp;

    Hero(int hp) {
        this.hp = hp;
    }

    static Hero load(int hp) throws BrokenSaveException {
        if (hp < 1) {
            throw new BrokenSaveException();
        }
        return new Hero(hp);
    }
}

public class Main {
    public static void main(String[] args) throws BrokenSaveException {
        Scanner sc = new Scanner(System.in);
        int hp = sc.nextInt();
        Hero hero = Hero.load(hp);
        System.out.println("HP " + hero.hp + " で始める");
    }
}
