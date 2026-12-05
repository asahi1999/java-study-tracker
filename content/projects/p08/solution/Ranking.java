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

    static Log parse(String line) {
        String[] parts = line.split(",");
        return new Log(parts[0], parts[1], Integer.parseInt(parts[2]));
    }

    static List<Log> parseAll(List<String> lines) {
        return lines.stream().filter(l -> !l.isEmpty()).map(Ranking::parse).toList();
    }

    // ===== 段階2: ランキング =====

    static List<Log> top(List<Log> logs, int n) {
        return logs.stream()
                .sorted(Comparator.comparingInt(Log::score).reversed().thenComparing(Log::hero))
                .limit(n)
                .toList();
    }

    static Optional<Log> best(List<Log> logs, String hero) {
        return logs.stream()
                .filter(l -> l.hero().equals(hero))
                .sorted(Comparator.comparingInt(Log::score).reversed())
                .findFirst();
    }

    // ===== 段階3: 魔物ごとの棒グラフ =====

    static Map<String, Integer> totalsByMonster(List<Log> logs) {
        return logs.stream()
                .collect(Collectors.groupingBy(Log::monster, TreeMap::new, Collectors.summingInt(Log::score)));
    }

    static List<String> chart(Map<String, Integer> totals) {
        int max = Collections.max(totals.values());
        return totals.entrySet().stream()
                .map(e -> e.getKey() + " " + "=".repeat(e.getValue() * 20 / max) + " " + e.getValue())
                .toList();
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
