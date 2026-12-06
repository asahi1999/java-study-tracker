package com.example.dungeon;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DungeonController {

    @GetMapping("/api/hello")
    public String hello() {
        return "ようこそ、ダンジョンへ！";
    }

    @GetMapping("/api/hero")
    public Hero hero() {
        return new Hero("勇者", 30, 30);
    }

    @GetMapping("/api/maps/{floor}")
    public FloorMap map(@PathVariable int floor) {
        return new FloorMap(floor, Floors.rows(floor));
    }
}
