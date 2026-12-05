import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

public class Explore {
    static final int MAX_ITEMS = 5;

    // ===== 段階1: 拾う・使う =====

    static boolean pick(List<String> bag, String item) {
        if (bag.size() >= MAX_ITEMS) {
            return false;
        }
        bag.add(item);
        return true;
    }

    static boolean use(List<String> bag, String item) {
        return bag.remove(item);
    }

    // ===== 段階2: 種類ごとに数える =====

    static Map<String, Integer> countKinds(List<String> bag) {
        Map<String, Integer> counts = new TreeMap<>();
        for (String item : bag) {
            counts.put(item, counts.getOrDefault(item, 0) + 1);
        }
        return counts;
    }

    static String mostKind(Map<String, Integer> counts) {
        String best = "なし";
        int bestCount = 0;
        for (Map.Entry<String, Integer> e : counts.entrySet()) {
            if (e.getValue() > bestCount) {
                best = e.getKey();
                bestCount = e.getValue();
            }
        }
        return best;
    }

    // ===== 段階3: 魔物図鑑 =====

    static Set<String> dexOf(List<String> met) {
        Set<String> dex = new TreeSet<>();
        for (String name : met) {
            dex.add(name);
        }
        return dex;
    }

    static void showDex(Set<String> dex, List<String> all) {
        System.out.println("== 魔物図鑑 " + dex.size() + "/" + all.size() + " ==");
        for (int i = 0; i < all.size(); i++) {
            String name = all.get(i);
            if (dex.contains(name)) {
                System.out.println("No." + (i + 1) + " " + name);
            } else {
                System.out.println("No." + (i + 1) + " ???");
            }
        }
    }

    // ===== 冒険（ここから下は直さなくてよい） =====

    public static void main(String[] args) {
        String[] log = {
            "拾う 薬", "出会う スライム", "拾う 金貨", "拾う 剣", "出会う コウモリ", "拾う 薬", "使う 薬",
            "出会う スライム", "拾う 金貨", "拾う 鍵", "拾う 盾", "使う 毒消し",
        };
        List<String> allMonsters = List.of("スライム", "コウモリ", "ゴブリン", "ゴースト");

        List<String> bag = new ArrayList<>();
        List<String> met = new ArrayList<>();
        for (String line : log) {
            String[] words = line.split(" ");
            String what = words[1];
            switch (words[0]) {
                case "拾う" -> {
                    if (pick(bag, what)) {
                        System.out.println("拾った: " + what);
                    } else {
                        System.out.println("いっぱいで拾えない: " + what);
                    }
                }
                case "使う" -> {
                    if (use(bag, what)) {
                        System.out.println("使った: " + what);
                    } else {
                        System.out.println("持っていない: " + what);
                    }
                }
                default -> {
                    met.add(what);
                    System.out.println("出会った: " + what);
                }
            }
        }

        System.out.println("== 持ち物 " + bag.size() + "/" + MAX_ITEMS + " ==");
        for (int i = 0; i < bag.size(); i++) {
            System.out.println((i + 1) + ". " + bag.get(i));
        }

        Map<String, Integer> counts = countKinds(bag);
        System.out.println("== 種類ごとの数 ==");
        for (Map.Entry<String, Integer> e : counts.entrySet()) {
            System.out.println(e.getKey() + " x" + e.getValue());
        }
        System.out.println("いちばん多い: " + mostKind(counts));

        showDex(dexOf(met), allMonsters);
    }
}
