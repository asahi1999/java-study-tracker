int heal(int hp) {
    hp = hp + 5;
    return hp;
}

void main() {
    int hp = 3;
    heal(hp);
    System.out.println(hp);
    hp = heal(hp);
    System.out.println(hp);
}
