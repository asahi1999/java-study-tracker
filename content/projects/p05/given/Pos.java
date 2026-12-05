// マスの位置（読むだけ）。左上が (0, 0)。x は右へ、y は下へ増える
public record Pos(int x, int y) {
    @Override
    public String toString() {
        return "(" + x + ", " + y + ")";
    }
}
