/**
 * 入力の渡し方（ブラウザ版。teavm-javac には System.setIn が無い。設計書 4-6）。
 * 代わりの Scanner（java/shim）に入力を渡す。new Scanner(System.in) はこの入力を読む。
 */
final class StdinBridge {
    private StdinBridge() {}

    static void set(String input) {
        java.util.Scanner.setInput(input);
    }
}
