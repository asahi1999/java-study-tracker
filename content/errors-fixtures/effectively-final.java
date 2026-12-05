import java.util.List;

void main() {
    List<Integer> scores = List.of(30, 50);
    int total = 0;
    scores.forEach(s -> total += s);
    System.out.println(total);
}
