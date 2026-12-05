import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

//@fold 前の問題の Score と ScoreService（読むだけ）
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
        return scores.stream().sorted(Comparator.comparingInt(Score::steps)).limit(3).toList();
    }
}
//@end

class ScoreController {
    private final ScoreService service;

    ScoreController(ScoreService service) {
        this.service = null; //@write
    }

    String post(String name, int steps) {
        service.add(new Score(name, steps));
        return name + " を登録";
    }

    List<String> ranking() {
        return service.top3().stream().map(s -> s.name() + " " + s.steps() + "歩").toList();
    }
}

public class Main {
    public static void main(String[] args) {
        // 起動のときに Spring Boot がすること（Service を1つ作り、Controller に渡す）を、自分で書いた
        ScoreService service = new ScoreService();
        ScoreController web = new ScoreController(service);
        ScoreController phone = new ScoreController(service);
        System.out.println(web.post("ユウ", 40));
        System.out.println(phone.post("ミナ", 25));
        System.out.println(web.post("リク", 12));
        System.out.println(phone.ranking());
    }
}
