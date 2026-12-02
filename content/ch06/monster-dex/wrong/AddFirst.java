// expect: test

import java.util.Scanner;
import java.util.Set;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String[] met = sc.nextLine().split(" ");
        Set<String> dex = new TreeSet<>();
        for (String name : met) {
            dex.add(name);
            if (dex.contains(name)) {
                System.out.println("また会った: " + name);
            } else {
                System.out.println("新しい魔物: " + name);
            }
        }
        System.out.println("図鑑 " + dex);
    }
}
