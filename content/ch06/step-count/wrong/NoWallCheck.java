// expect: exception java.lang.ArrayIndexOutOfBoundsException

import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Deque;

record Pos(int x, int y) {
}

public class Main {
    static int[][] distances(char[][] map, Pos start) {
        int[][] dist = new int[map.length][map[0].length];
        for (int[] row : dist) {
            Arrays.fill(row, -1);
        }
        int[] dx = { 1, 0, -1, 0 };
        int[] dy = { 0, 1, 0, -1 };
        Deque<Pos> queue = new ArrayDeque<>();
        dist[start.y()][start.x()] = 0;
        queue.offer(start);
        while (!queue.isEmpty()) {
            Pos p = queue.poll();
            for (int i = 0; i < 4; i++) {
                int nx = p.x() + dx[i];
                int ny = p.y() + dy[i];
                if (dist[ny][nx] == -1) {
                    dist[ny][nx] = dist[p.y()][p.x()] + 1;
                    queue.offer(new Pos(nx, ny));
                }
            }
        }
        return dist;
    }

    public static void main(String[] args) {
        String[] rows = {
            "###########",
            "#.....#...#",
            "#.###.#.#.#",
            "#...#...#.#",
            "###.#.###.#",
            "#........>#",
            "###########"
        };
        char[][] map = new char[rows.length][];
        for (int i = 0; i < rows.length; i++) {
            map[i] = rows[i].toCharArray();
        }
        int[][] dist = distances(map, new Pos(1, 1));
        System.out.println("階段まで " + dist[5][9] + " 歩");
    }
}
