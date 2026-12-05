package com.example.dungeon;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;
import org.junit.jupiter.api.Test;

class ScoreServiceTest {

    @Test
    void top3() {
        ScoreService service = new ScoreService();
        service.add(new Score("ユウ", 40));
        service.add(new Score("ミナ", 25));
        service.add(new Score("リク", 12));
        service.add(new Score("ケン", 30));

        List<Score> expected = List.of(new Score("リク", 12), new Score("ミナ", 25), new Score("ケン", 30));
        assertEquals(expected, service.top3());
    }
}
