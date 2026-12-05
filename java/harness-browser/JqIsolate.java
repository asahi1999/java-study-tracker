/**
 * 実行の単位を動かす（ブラウザ版）。teavm にはクラスローダーが無いので、ここでは新しくしない。
 * ブラウザでは JS が単位ごとに Wasm のインスタンスを作り直して「--unit」で呼ぶので、この道は通らない
 * （引数なしで動かしたときだけ。そのときは static な状態が単位をまたいで残る。コードレビュー 2〜4a H-1）。
 */
final class JqIsolate {
    private JqIsolate() {}

    static String unit(int k, String carry) {
        return JqRun.unit(k, carry);
    }
}
