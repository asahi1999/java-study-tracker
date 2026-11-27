String wall(int width) {
    return "#".repeat(width);
}

String wall(int width, String tile) {
    return tile.repeat(width);
}

void showRoom(int width) {
    System.out.println(wall(width));
    System.out.println("#" + ".".repeat(width - 2) + "#");
    System.out.println(wall(width));
}

void main() {
    showRoom(7);
    System.out.println(wall(7, "*"));
}
