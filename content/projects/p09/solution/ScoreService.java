package com.example.dungeon;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class ScoreService {
    private final List<Score> scores = new ArrayList<>();

    public void add(Score score) {
        scores.add(score);
    }

    public List<Score> all() {
        return new ArrayList<>(scores);
    }

    public List<Score> top3() {
        return scores.stream()
                .sorted(Comparator.comparingInt(Score::steps))
                .limit(3)
                .toList();
    }
}
