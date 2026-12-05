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
        try {
            Hero hero = Hero.load(hp);
            System.out.println("HP " + hero.hp + " で始める");
        } catch (BrokenSaveException e) {
            System.out.println("セーブが壊れている。はじめから");
            Hero hero = new Hero(30);
            System.out.println("HP " + hero.hp + " で始める");
        }
    }
}
