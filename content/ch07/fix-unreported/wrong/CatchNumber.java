// expect: compile unreported-exception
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
        Hero hero;
        try {
            hero = Hero.load(hp);
        } catch (NumberFormatException e) {
            System.out.println("セーブが壊れている。はじめから");
            hero = new Hero(30);
        }
        System.out.println("HP " + hero.hp + " で始める");
    }
}
