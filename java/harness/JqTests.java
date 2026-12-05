import java.util.Objects;

/**
 * テスト関数の基底クラス（設計書 5-2・5-3 の judge.mode: tests・both）。教材の Tests.java は
 * {@code final class JqProblemTests extends JqTests { @Override void run(int stage) { ... } }} と書く。
 * check 1件が松明1本。値を作る途中の例外も、1件の失敗として捕まえる。
 */
abstract class JqTests {
    /** 値を作る（学習者のメソッドを呼ぶ）。例外を投げてもよい */
    interface Value {
        Object get() throws Throwable;
    }

    /** 動かすだけ（戻り値の無いメソッドを呼ぶ）。例外を投げてもよい */
    interface Action {
        void run() throws Throwable;
    }

    private int stage;
    private int passed;
    private int total;

    /** 段階（手元課題の段階。小問はいつも 1）ごとのテスト */
    abstract void run(int stage);

    /** JqCases から呼ぶ。その段階のテストを動かして {通った数, 全部の数} を返す */
    static int[] runStage(JqTests tests, int stage) {
        tests.stage = stage;
        tests.passed = 0;
        tests.total = 0;
        try {
            tests.run(stage);
        } catch (Throwable t) {
            // check の外で起きた例外（テストの準備で学習者のコードが例外を投げたなど）も1件の失敗にする
            tests.report("テストの準備", false, null, null, t);
        }
        return new int[] {tests.passed, tests.total};
    }

    /** 値が等しいか（Objects.deepEquals。配列は中身で比べる） */
    final void check(String name, Value actual, Object expected) {
        Object value;
        try {
            value = actual.get();
        } catch (Throwable t) {
            report(name, false, JqText.show(expected), null, t);
            return;
        }
        String[] shown = JqText.showPair(expected, value);
        report(name, Objects.deepEquals(value, expected), shown[0], shown[1], null);
    }

    /** 小数が誤差 tolerance 以内で等しいか */
    final void checkNear(String name, Value actual, double expected, double tolerance) {
        Object value;
        try {
            value = actual.get();
        } catch (Throwable t) {
            report(name, false, JqText.show(expected), null, t);
            return;
        }
        boolean ok = value instanceof Number
                && Math.abs(((Number) value).doubleValue() - expected) <= tolerance;
        report(name, ok, JqText.show(expected), JqText.show(value), null);
    }

    /** stdin を入力にして action を動かし、標準出力が expected と同じか（比べ方は出力の比較と同じ） */
    final void checkOutput(String name, String stdin, Action action, String expected) {
        StdinBridge.set(stdin);
        JqCapture.begin();
        Throwable error = null;
        try {
            action.run();
        } catch (Throwable t) {
            error = t;
        }
        String out = JqCapture.end();
        if (error != null) JqRun.printUncaught(error);
        report(name, error == null && JqText.same(expected, out), expected, out, error);
    }

    /** action が type（かその子）の例外を投げるか */
    final void checkThrows(String name, Class<? extends Throwable> type, Action action) {
        try {
            action.run();
        } catch (Throwable t) {
            if (type.isInstance(t)) report(name, true, null, null, null);
            else report(name, false, type.getName(), t.getClass().getName(), t);
            return;
        }
        report(name, false, type.getName(), "例外が起きなかった", null);
    }

    private void report(String name, boolean ok, String expected, String actual, Throwable error) {
        total++;
        if (ok) passed++;
        JqProtocol.Obj line = new JqProtocol.Obj().str("t", "check").num("stage", stage).str("name", name)
                .bool("ok", ok);
        if (!ok) {
            line.str("expected", JqProtocol.cut(expected)).str("actual", JqProtocol.cut(actual));
            line.raw("error", error == null ? "null" : JqRun.errorJson(error));
        }
        JqProtocol.emit(line);
    }
}
