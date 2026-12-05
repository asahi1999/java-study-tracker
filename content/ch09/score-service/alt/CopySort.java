import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

record Score(String name, int steps) {
}

class ScoreService {
    private final List<Score> scores = new ArrayList<>();

    void add(Score score) {
        scores.add(score);
    }

    List<Score> all() {
        return new ArrayList<>(scores);
    }

    List<Score> top3() {
        List<Score> copy = new ArrayList<>(scores);
        copy.sort(Comparator.comparingInt(Score::steps));
        return copy.stream().limit(3).toList();
    }
}

public class Main {
    public static void main(String[] args) {
        ScoreService service = new ScoreService();
        service.add(new Score("ユウ", 40));
        service.add(new Score("ミナ", 25));
        service.add(new Score("リク", 12));
        service.add(new Score("ケン", 25));
        service.add(new Score("サラ", 30));
        System.out.println("== ランキング ==");
        for (Score s : service.top3()) {
            System.out.println(s.name() + " " + s.steps() + "歩");
        }
        System.out.println("== 記録（登録した順） ==");
        for (Score s : service.all()) {
            System.out.println(s.name() + " " + s.steps() + "歩");
        }
    }
}
