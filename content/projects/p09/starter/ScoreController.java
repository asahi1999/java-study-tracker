package com.example.dungeon;

import java.util.ArrayList;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ScoreController {

    // 段階4: POST /api/scores でスコアを受け取って覚え、GET /api/scores で全部を返す

    // 段階5: 覚える仕事を ScoreService に移し、GET /api/ranking で上位3件を返す
}
