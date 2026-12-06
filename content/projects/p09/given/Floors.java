package com.example.dungeon;

import java.util.List;

/**
 * ダンジョンのマップ（配るファイル。直さなくてよい）。
 * # は壁、. は床、@ は勇者のスタート、> は下り階段（ゴール）
 */
public final class Floors {
    private Floors() {
    }

    /** floor 階のマップ（1行ずつ）。無い階は空の List */
    public static List<String> rows(int floor) {
        return switch (floor) {
            case 1 -> List.of(
                    "##########",
                    "#@...#...#",
                    "#.##.#.#.#",
                    "#.#....#.#",
                    "#.#.####.#",
                    "#...#...>#",
                    "##########");
            case 2 -> List.of(
                    "############",
                    "#@....#....#",
                    "#.###.#.##.#",
                    "#...#...#..#",
                    "###.#####.##",
                    "#.....>....#",
                    "############");
            default -> List.of();
        };
    }
}
