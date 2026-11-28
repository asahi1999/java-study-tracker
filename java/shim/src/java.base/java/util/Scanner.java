package java.util;

import java.io.Closeable;
import java.io.InputStream;

/**
 * Java ダンジョン工房の代わりの Scanner（設計書 4-6）。teavm-javac の標準ライブラリには Scanner が無いので、
 * 学習で使う分だけを、JDK の Scanner と同じ結果になるように作る（java/test-vectors/scanner.json で確かめる）。
 *
 * - new Scanner(System.in) は、Scanner.setInput で渡された入力を読む（渡されたストリームは見ない）
 * - 作った時点の入力を持つ（あとで setInput されても変わらない。JDK で System.setIn を差し替えても、
 *   作り済みの Scanner が古いストリームを読むのと同じ）
 * - 最初に読んだ Scanner が残りの入力を全部持っていく（JDK は System.in を 8KB ずつ読むので、短い入力では
 *   2つ目の new Scanner(System.in) には何も残らない。それと同じ）
 */
public final class Scanner implements Iterator<String>, Closeable {
    /** System.in の代わり。setInput のたびに新しくする */
    private static final class Source {
        final String text;
        int pos;

        Source(String text) {
            this.text = text;
        }
    }

    private static Source stdin = new Source("");

    /** 判定のハーネス（StdinBridge）が、ケースごとの入力を渡す */
    public static void setInput(String input) {
        stdin = new Source(input == null ? "" : input);
    }

    private final Source source; // System.in から読むとき。文字列から読むときは null
    private String buf; // 読み込んだ入力（System.in のときは最初に読むときに取る）
    private int pos;
    private boolean closed;

    public Scanner(InputStream in) {
        if (in == null) throw new NullPointerException();
        this.source = stdin;
    }

    public Scanner(String text) {
        if (text == null) throw new NullPointerException();
        this.source = null;
        this.buf = text;
    }

    private void ensureOpen() {
        if (closed) throw new IllegalStateException("Scanner closed");
    }

    private String input() {
        ensureOpen();
        if (buf == null) {
            buf = source.text.substring(source.pos);
            source.pos = source.text.length();
        }
        return buf;
    }

    private static boolean isSpace(char c) {
        return Character.isWhitespace(c);
    }

    /** 区切り（空白）を読み飛ばした位置 */
    private int skipSpace() {
        String s = input();
        int p = pos;
        while (p < s.length() && isSpace(s.charAt(p))) p++;
        return p;
    }

    /** 次の字句の終わりの位置（start は字句の頭） */
    private int tokenEnd(int start) {
        String s = buf;
        int p = start;
        while (p < s.length() && !isSpace(s.charAt(p))) p++;
        return p;
    }

    /** 次の字句（読み進めない）。無ければ null */
    private String peek() {
        int start = skipSpace();
        int end = tokenEnd(start);
        return start == end ? null : buf.substring(start, end);
    }

    /** 次の字句を読み進める。無ければ NoSuchElementException */
    private String take() {
        int start = skipSpace();
        int end = tokenEnd(start);
        if (start == end) {
            pos = start;
            throw new NoSuchElementException();
        }
        pos = end;
        return buf.substring(start, end);
    }

    /** 型が合わないとき。区切りは読み飛ばし、字句は読み進めない（JDK と同じ） */
    private InputMismatchException mismatch(String token) {
        pos = skipSpace();
        return new InputMismatchException("For input string: \"" + token + "\"");
    }

    private String need() {
        String t = peek();
        if (t == null) {
            pos = skipSpace();
            throw new NoSuchElementException();
        }
        return t;
    }

    public boolean hasNext() {
        return peek() != null;
    }

    public String next() {
        return take();
    }

    public boolean hasNextInt() {
        String t = peek();
        return t != null && parseInteger(t, Integer.MIN_VALUE, Integer.MAX_VALUE) != null;
    }

    public int nextInt() {
        String t = need();
        Long v = parseInteger(t, Integer.MIN_VALUE, Integer.MAX_VALUE);
        if (v == null) throw mismatch(t);
        take();
        return (int) (long) v;
    }

    public long nextLong() {
        String t = need();
        Long v = parseInteger(t, Long.MIN_VALUE, Long.MAX_VALUE);
        if (v == null) throw mismatch(t);
        take();
        return v;
    }

    public double nextDouble() {
        String t = need();
        Double v = parseDecimal(t);
        if (v == null) throw mismatch(t);
        take();
        return v;
    }

    public boolean nextBoolean() {
        String t = need();
        if (t.equalsIgnoreCase("true")) {
            take();
            return true;
        }
        if (t.equalsIgnoreCase("false")) {
            take();
            return false;
        }
        throw mismatch(t);
    }

    public boolean hasNextLine() {
        return pos < input().length();
    }

    public String nextLine() {
        String s = input();
        if (pos >= s.length()) throw new NoSuchElementException("No line found");
        int p = pos;
        while (p < s.length()) {
            char c = s.charAt(p);
            if (c == '\n' || c == '\r' || c == ' ' || c == ' ' || c == '\u0085') break;
            p++;
        }
        String line = s.substring(pos, p);
        if (p < s.length()) {
            p += (s.charAt(p) == '\r' && p + 1 < s.length() && s.charAt(p + 1) == '\n') ? 2 : 1;
        }
        pos = p;
        return line;
    }

    public void close() {
        if (closed) return;
        closed = true;
        // System.in も閉じる（JDK と同じく、あとで作った Scanner は何も読めない）
        if (source != null) source.pos = source.text.length();
    }

    public void remove() {
        throw new UnsupportedOperationException();
    }

    // ---------------------------------------------------------------------------------------------
    // 数の読み取り（JDK の Scanner の、英語・日本語のロケールでの書き方に合わせる）

    /** 符号のあとが 1〜3桁ずつ , で区切った数字か、区切りの無い数字か。区切りを除いた数字を返す */
    private static String digits(String t, int from) {
        int n = t.length() - from;
        if (n <= 0) return null;
        boolean grouped = t.indexOf(',', from) >= 0;
        StringBuilder sb = new StringBuilder();
        if (!grouped) {
            for (int i = from; i < t.length(); i++) {
                if (Character.digit(t.charAt(i), 10) < 0) return null;
                sb.append((char) ('0' + Character.digit(t.charAt(i), 10)));
            }
            return sb.toString();
        }
        int first = t.indexOf(',', from) - from;
        if (first < 1 || first > 3) return null;
        int run = 0;
        for (int i = from; i < t.length(); i++) {
            char c = t.charAt(i);
            if (c == ',') {
                if (i > from + first && run != 3) return null;
                run = 0;
                continue;
            }
            if (Character.digit(c, 10) < 0) return null;
            sb.append((char) ('0' + Character.digit(c, 10)));
            run++;
        }
        return run == 3 ? sb.toString() : null;
    }

    private static Long parseInteger(String t, long min, long max) {
        int i = 0;
        boolean negative = false;
        if (t.length() > 0 && (t.charAt(0) == '-' || t.charAt(0) == '+')) {
            negative = t.charAt(0) == '-';
            i = 1;
        }
        String d = digits(t, i);
        if (d == null) return null;
        // 桁が多すぎるものは範囲の外（先頭の 0 を除いて数える）
        int k = 0;
        while (k < d.length() - 1 && d.charAt(k) == '0') k++;
        if (d.length() - k > 19) return null;
        long value = 0;
        for (int j = k; j < d.length(); j++) {
            int digit = d.charAt(j) - '0';
            // value * 10 + digit が long に収まるか（負の側で数える）
            if (value < (Long.MIN_VALUE + digit) / 10) return null;
            value = value * 10 - digit;
        }
        if (!negative) {
            if (value == Long.MIN_VALUE) return null;
            value = -value;
        }
        if (value < min || value > max) return null;
        return value;
    }

    private static Double parseDecimal(String t) {
        int i = 0;
        boolean negative = false;
        if (t.length() > 0 && (t.charAt(0) == '-' || t.charAt(0) == '+')) {
            negative = t.charAt(0) == '-';
            i = 1;
        }
        String rest = t.substring(i);
        if (rest.equals("NaN")) return Double.NaN;
        if (rest.equals("Infinity") || rest.equals("∞")) {
            return negative ? Double.NEGATIVE_INFINITY : Double.POSITIVE_INFINITY;
        }
        // 整数部（, の区切りも可）. 小数部 e 指数
        int dot = rest.indexOf('.');
        int exp = Math.max(rest.indexOf('e'), rest.indexOf('E'));
        int intEnd = dot >= 0 ? dot : (exp >= 0 ? exp : rest.length());
        if (exp >= 0 && dot > exp) return null;
        String intPart = rest.substring(0, intEnd);
        String fracPart = dot >= 0 ? rest.substring(dot + 1, exp >= 0 ? exp : rest.length()) : "";
        String expPart = exp >= 0 ? rest.substring(exp + 1) : null;
        String intDigits = intPart.isEmpty() ? "" : digits(intPart, 0);
        if (intDigits == null) return null;
        for (int j = 0; j < fracPart.length(); j++) {
            if (Character.digit(fracPart.charAt(j), 10) < 0) return null;
        }
        if (intDigits.isEmpty() && fracPart.isEmpty()) return null;
        StringBuilder sb = new StringBuilder();
        if (negative) sb.append('-');
        sb.append(intDigits.isEmpty() ? "0" : intDigits);
        if (!fracPart.isEmpty()) {
            sb.append('.');
            for (int j = 0; j < fracPart.length(); j++) sb.append((char) ('0' + Character.digit(fracPart.charAt(j), 10)));
        }
        if (expPart != null) {
            int e = 0;
            if (expPart.length() > 0 && (expPart.charAt(0) == '-' || expPart.charAt(0) == '+')) e = 1;
            if (e >= expPart.length()) return null;
            for (int j = e; j < expPart.length(); j++) {
                if (expPart.charAt(j) < '0' || expPart.charAt(j) > '9') return null;
            }
            sb.append('e').append(expPart);
        }
        return Double.parseDouble(sb.toString());
    }
}
