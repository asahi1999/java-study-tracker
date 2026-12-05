import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

public class Explore {
    static final int MAX_ITEMS = 5;

    // ===== 段階1: 拾う・使う =====

    // 持ち物が MAX_ITEMS 個のときは入れずに false。入れたら true
    static boolean pick(List<String> bag, String item) {
        // ここに書く
        return false;
    }

    // 持っていれば最初の1つを消して true。持っていなければ false
    static boolean use(List<String> bag, String item) {
        // ここに書く
        return false;
    }

    // ===== 段階2: 種類ごとに数える =====

    // 種類ごとの個数（キーが名前、値が個数）。名前の順に並べる
    static Map<String, Integer> countKinds(List<String> bag) {
        Map<String, Integer> counts = new TreeMap<>();
        // ここに書く
        return counts;
    }

    // いちばん多い種類の名前。同じ数なら名前の順で先のほう。空なら "なし"
    static String mostKind(Map<String, Integer> counts) {
        // ここに書く
        return "なし";
    }

    // ===== 段階3: 魔物図鑑 =====

    // 出会った魔物を、同じ魔物は1つにして、名前の順に並べた図鑑
    static Set<String> dexOf(List<String> met) {
        Set<String> dex = new TreeSet<>();
        // ここに書く
        return dex;
    }

    // 図鑑を出す。all の順に番号を付け、図鑑に無い魔物は ？？？ と出す
    static void showDex(Set<String> dex, List<String> all) {
        // ここに書く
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
