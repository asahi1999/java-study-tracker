// expect: test
int twice(int n) {
    return n * 3;
}

double half(int n) {
    return n / 2.0;
}

void show(int n) {
    System.out.println("#".repeat(n));
}

int divide(int a, int b) {
    return a / b;
}

void main() {
    System.out.println(twice(2));
}
