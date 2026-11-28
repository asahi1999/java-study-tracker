class Monster {
}

class Slime extends Monster {
}

class Chaser extends Monster {
    int speed = 1;
}

void main() {
    Monster m = new Slime();
    Chaser c = (Chaser) m;
    System.out.println(c.speed);
}
