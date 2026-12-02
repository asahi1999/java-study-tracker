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
                if (map[ny][nx] != '#' && dist[ny][nx] == -1) {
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
        Pos start = new Pos(1, 1);
        Pos goal = new Pos(9, 5);
        int[][] dist = distances(map, start);
        int[] dx = { 1, 0, -1, 0 };
        int[] dy = { 0, 1, 0, -1 };
        Pos p = goal;
        for (int step = dist[goal.y()][goal.x()] - 1; step >= 1; step--) {
            Pos next = p;
            for (int i = 0; i < 4; i++) {
                int nx = p.x() + dx[i];
                int ny = p.y() + dy[i];
                if (dist[nx][ny] == step) {
                    next = new Pos(nx, ny);
                }
            }
            p = next;
            map[p.y()][p.x()] = '*';
        }
        map[start.y()][start.x()] = '@';
        for (char[] row : map) {
            System.out.println(new String(row));
        }
    }
}
