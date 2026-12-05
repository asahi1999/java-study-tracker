// expect: exception java.lang.NullPointerException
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
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int hp = sc.nextInt();
        Hero hero = null;
        try {
            hero = Hero.load(hp);
        } catch (BrokenSaveException e) {
            System.out.println("セーブが壊れている。はじめから");
        }
        System.out.println("HP " + hero.hp + " で始める");
    }
}
