package com.example.dungeon;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ScoreController {
    private final ScoreService service;

    public ScoreController(ScoreService service) {
        this.service = service;
    }

    @PostMapping("/api/scores")
    public Score add(@RequestBody Score score) {
        service.add(score);
        return score;
    }

    @GetMapping("/api/scores")
    public List<Score> all() {
        return service.all();
    }

    @GetMapping("/api/ranking")
    public List<Score> ranking() {
        return service.top3();
    }
}
