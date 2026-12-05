/**
 * 判定の入口（設計書 5-2・5-3）。JqCases の段階とケースを、1つずつ「実行の単位」に分けて動かす。
 * 単位0は「そのまま実行」（問題の既定の入力で動かす。期待する出力を持たず、数えない）。そのあと段階ごとに、
 * ケース1件ずつ、テスト関数（judge.mode: tests・both）は段階ごとに1単位。
 * 単位ごとに状態（static なフィールド・static な Scanner・出力の上限の数え）を新しくする（コードレビュー 2〜4a H-1）。
 * - JDK（content-verify・JqCheck.java）: 引数なしで動かす。JqIsolate が単位ごとに新しいクラスローダーで読み直す
 * - ブラウザ（teavm）: 引数「--unit 番号 carry」で1単位だけ動かす。JS が単位ごとに Wasm のインスタンスを作り直し、
 *   判定の行 unit の carry を次の単位に渡す（段階・全体の数を引き継ぐ）
 */
final class JqRun {
    private JqRun() {}

    public static void main(String[] args) {
        if (args.length == 3 && "--unit".equals(args[0])) {
            unit(Integer.parseInt(args[1]), args[2]);
            System.exit(0);
        }
        String carry = "";
        for (int k = 0; carry != null; k++) carry = JqIsolate.unit(k, carry);
        System.exit(0);
    }

    /** 単位の段階（0 = そのまま実行）とケースの番号（0始まり。-1 = その段階のテスト関数）。並びは単位の順 */
    private static int[][] plan() {
        int count = 1;
        for (int stage = 1; stage <= JqCases.STAGES; stage++) {
            for (int s : JqCases.CASE_STAGE) if (s == stage) count++;
            if (JqCases.HAS_TESTS) count++;
        }
        int[][] units = new int[count][];
        units[0] = new int[] {0, -2};
        int k = 1;
        for (int stage = 1; stage <= JqCases.STAGES; stage++) {
            for (int i = 0; i < JqCases.CASE_STAGE.length; i++) {
                if (JqCases.CASE_STAGE[i] == stage) units[k++] = new int[] {stage, i};
            }
            if (JqCases.HAS_TESTS) units[k++] = new int[] {stage, -1};
        }
        return units;
    }

    /**
     * k 番目の単位を動かして判定の行を出す。carry は前の単位までの数（「段階の通った数,段階の数,全体の通った数,全体の数」。
     * 最初は空）。最後の単位なら done まで出して null を返す。返す値は判定の行 unit にも書く（ブラウザの JS が読む）
     */
    static String unit(int k, String carry) {
        JqCapture.install();
        int[] t = {0, 0, 0, 0};
        if (!carry.isEmpty()) {
            String[] parts = carry.split(",");
            for (int i = 0; i < 4; i++) t[i] = Integer.parseInt(parts[i]);
        }
        int[][] units = plan();
        int stage = units[k][0];
        int index = units[k][1];
        if (k == 0) {
            JqProtocol.hello();
            runCase(0, 0, "そのまま実行", JqCases.STDIN, null);
        } else if (index >= 0) {
            Boolean ok = runCase(stage, index + 1, JqCases.CASE_NAME[index], JqCases.CASE_STDIN[index],
                    JqCases.CASE_EXPECTED[index]);
            if (ok != null) {
                t[1]++;
                if (ok) t[0]++;
            }
        } else {
            int[] tests = JqCases.tests(stage);
            t[0] += tests[0];
            t[1] += tests[1];
        }
        boolean last = k + 1 >= units.length;
        int nextStage = last ? JqCases.STAGES + 1 : units[k + 1][0];
        if (nextStage != stage) {
            if (stage > 0) {
                JqProtocol.stage(stage, t[0], t[1]);
                t[2] += t[0];
                t[3] += t[1];
                t[0] = 0;
                t[1] = 0;
            }
            // ケースもテストも無い段階（教材では作らない）も、前と同じく 0 / 0 の stage を出す
            for (int s = stage + 1; s < nextStage; s++) JqProtocol.stage(s, 0, 0);
        }
        if (last) JqProtocol.done(t[2], t[3]);
        String next = last ? null : t[0] + "," + t[1] + "," + t[2] + "," + t[3];
        JqProtocol.emit(new JqProtocol.Obj().str("t", "unit").num("k", k).str("carry", next));
        return next;
    }

    /** 1件のケースを動かして判定の行を出す。期待する出力が無いケースは null（数えない） */
    private static Boolean runCase(int stage, int index, String name, String stdin, String expected) {
        StdinBridge.set(stdin);
        JqCapture.begin();
        Throwable error = null;
        try {
            JqEntry.run();
        } catch (Throwable t) {
            error = t;
        }
        String actual = JqCapture.end();
        if (error != null) printUncaught(error);
        Boolean ok = expected == null ? null : (error == null && JqText.same(expected, actual));
        JqProtocol.Obj line = new JqProtocol.Obj().str("t", "case").num("stage", stage).num("i", index)
                .str("name", name).bool("ok", ok);
        if (Boolean.FALSE.equals(ok)) line.str("expected", JqProtocol.cut(expected));
        line.str("actual", JqProtocol.cut(actual));
        line.raw("error", error == null ? "null" : errorJson(error));
        JqProtocol.emit(line);
        return ok;
    }

    /** 学習者のファイルのうち、スタックトレースで最初に出てくる行 */
    private static StackTraceElement learnerFrame(Throwable t) {
        for (StackTraceElement e : t.getStackTrace()) {
            if (isLearnerFile(e.getFileName()) && e.getLineNumber() > 0) return e;
        }
        return null;
    }

    private static boolean isLearnerFile(String fileName) {
        if (fileName == null) return false;
        for (String f : JqCases.FILES) {
            if (f.equals(fileName)) return true;
        }
        return false;
    }

    /** 例外の型と、学習者のファイルの行（判定の行の error。JqTests も使う） */
    static String errorJson(Throwable t) {
        StackTraceElement frame = learnerFrame(t);
        JqProtocol.Obj obj = new JqProtocol.Obj().str("type", t.getClass().getName());
        if (frame == null) {
            obj.raw("line", "null").raw("file", "null");
        } else {
            obj.num("line", frame.getLineNumber()).str("file", frame.getFileName());
        }
        return obj.end();
    }

    /**
     * 捕まえなかった例外を、JDK に近い形で標準エラーに出す。
     * メッセージは出さない（teavm-javac では null になり、JDK と食い違うため。02-requirements.md 8-3）。
     * 行は学習者と配ったファイルのものだけ。
     */
    static void printUncaught(Throwable t) {
        StringBuilder sb = new StringBuilder("Exception in thread \"main\" ").append(t.getClass().getName());
        for (StackTraceElement e : t.getStackTrace()) {
            if (!isLearnerFile(e.getFileName()) || e.getLineNumber() <= 0) continue;
            sb.append("\n\tat ").append(e.getClassName()).append('.').append(e.getMethodName()).append('(')
                    .append(e.getFileName()).append(':').append(e.getLineNumber()).append(')');
        }
        System.err.println(sb);
    }
}
