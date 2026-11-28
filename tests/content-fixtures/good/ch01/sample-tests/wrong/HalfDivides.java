// expect: exception java.lang.ArithmeticException
int twice(int n) {
    return n * 2;
}

double half(int n) {
    return n / (n - 3) * 1.5;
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
