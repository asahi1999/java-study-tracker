import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class Ranking {

    // ===== 段階1: 記録を読む =====

    // 1行 "勇者,魔物,点数" を Log にする
    static Log parse(String line) {
        // ここに書く
        return null;
    }

    // 空の行は飛ばし、残りの行を順番どおり Log にした List を返す
    static List<Log> parseAll(List<String> lines) {
        // ここに書く
        return List.of();
    }

    // ===== 段階2: ランキング =====

    // 点数の大きい順（同じ点数なら勇者の名前の順）に、上から n 件。渡された List は変えない
    static List<Log> top(List<Log> logs, int n) {
        // ここに書く
        return List.of();
    }

    // その勇者の、点数がいちばん大きい記録。記録が1つも無ければ空の Optional
    static Optional<Log> best(List<Log> logs, String hero) {
        // ここに書く
        return Optional.empty();
    }

    // ===== 段階3: 魔物ごとの棒グラフ =====

    // 魔物ごとの点数の合計（キーが魔物の名前、値が合計）。魔物の名前の順に並べる
    static Map<String, Integer> totalsByMonster(List<Log> logs) {
        // ここに書く
        return new TreeMap<>();
    }

    // 棒グラフの行の List。1行は「魔物 棒 合計」。いちばん大きい合計の棒が = 20個
    static List<String> chart(Map<String, Integer> totals) {
        // ここに書く
        return List.of();
    }

    // ===== 冒険の記録を見る（ここから下は直さなくてよい） =====

    public static void main(String[] args) {
        List<String> lines = List.of(
                "アサヒ,スライム,30",
                "ミナ,ゴブリン,80",
                "ケン,コウモリ,60",
                "",
                "アサヒ,ゴースト,90",
                "ミナ,スライム,40",
                "ケン,ゴブリン,30",
                "",
                "アサヒ,コウモリ,70",
                "ミナ,ドラゴン,150",
                "ケン,スライム,10");
        List<Log> logs = parseAll(lines);
        System.out.println("== 冒険の記録 " + logs.size() + "件 ==");

        List<Log> top = top(logs, 3);
        System.out.println("== ランキング ==");
        IntStream.range(0, top.size()).forEach(i -> {
            Log l = top.get(i);
            System.out.println((i + 1) + "位 " + l.hero() + " " + l.score() + "点 " + l.monster());
        });

        System.out.println("== 勇者ごとの最高記録 ==");
        for (String hero : List.of("アサヒ", "ミナ", "ケン", "ソラ")) {
            String text = best(logs, hero).map(l -> l.score() + "点 " + l.monster()).orElse("記録なし");
            System.out.println(hero + ": " + text);
        }

        System.out.println("== 魔物ごとの点数 ==");
        Map<String, Integer> totals = totalsByMonster(logs);
        if (!totals.isEmpty()) {
            chart(totals).forEach(System.out::println);
        }
    }
}

record Log(String hero, String monster, int score) {
}
