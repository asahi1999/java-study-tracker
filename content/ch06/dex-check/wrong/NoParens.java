// expect: compile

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
        }
        String[] all = { "スライム", "コウモリ", "ゴブリン", "チェイサー", "ゴースト" };
        for (String name : all) {
            if (dex.contains(name)) {
                System.out.println(name);
            } else {
                System.out.println("？？？");
            }
        }
        System.out.println("図鑑 " + dex.size + " / " + all.length + " 種");
    }
}
