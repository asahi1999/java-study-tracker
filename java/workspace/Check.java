import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;
import javax.tools.Diagnostic;
import javax.tools.DiagnosticCollector;
import javax.tools.JavaCompiler;
import javax.tools.JavaFileObject;
import javax.tools.StandardJavaFileManager;
import javax.tools.ToolProvider;

/**
 * 手元課題の判定（設計書 6-7）。章のフォルダで java Check.java と打つ（VS Code では Cmd+Shift+B）。
 * 1. 一時フォルダに、自分のファイル（コンパクトソースはクラスに包む。行は変わらない）と .jq/ の判定用のファイルを置く
 * 2. コンパイルする。エラーがあれば JQ-COMPILE の行を出して終わる
 * 3. 判定（JqRun）を別の java で動かす（20秒で止める）。標準エラーの判定の行（@@jq）を読む
 * 4. 段階ごとの PASS・FAIL と、クリアコードを出す
 * workspace-build（scripts/lib/workspace.ts）が設定の部分を書き換えて作る。手で直さない。
 * クラス名も章ごとに変える（JqCheckCh02 など）。作業フォルダ全体を VS Code で開いても、章ごとの Check が重複しないように。
 * Windows でも動くように、改行（CRLF）・ファイルの先頭の BOM・パスの区切りに頼らない
 */
public class Check {
    // @@CONFIG-BEGIN（workspace-build が書き換える）
    static final String PROJECT = "p00";
    static final int REV = 1;
    static final String CONTENT = "0";
    static final String SOURCE = "compact";
    static final String[] LEARNER_FILES = {"Hello.java"};
    static final String[] GIVEN_FILES = {};
    static final String[] STAGE_TITLES = {"手元の準備"};
    // @@CONFIG-END

    static final int TIMEOUT_SECONDS = 20;
    static final String FORMAT = "2";

    public static void main(String[] args) throws Exception {
        Path dir = Path.of("").toAbsolutePath();
        System.out.println("JQ-CHECK " + FORMAT + " " + PROJECT + " rev" + REV + " content " + CONTENT);
        if (!Files.isDirectory(dir.resolve(".jq"))) {
            System.out.println("判定用のフォルダ .jq が見つかりません。章のフォルダ（Check.java のあるフォルダ）で動かしてください。");
            System.out.println("例: cd ~/java-quest/" + chapterDir() + " && java Check.java");
            return;
        }
        Path tmp = Files.createTempDirectory("jq-check-");
        try {
            run(dir, tmp);
        } finally {
            deleteAll(tmp);
        }
    }

    static String chapterDir() {
        return "ch" + PROJECT.substring(1);
    }

    static void run(Path dir, Path tmp) throws Exception {
        Path src = Files.createDirectories(tmp.resolve("src"));
        Path out = Files.createDirectories(tmp.resolve("out"));
        List<Path> units = new ArrayList<>();
        Map<String, Integer> learnerLines = new LinkedHashMap<>();
        for (String name : LEARNER_FILES) {
            Path file = dir.resolve(name);
            if (!Files.isRegularFile(file)) {
                System.out.println(name + " が見つかりません。作業フォルダの zip を展開し直してください。");
                return;
            }
            String code = Files.readString(file, StandardCharsets.UTF_8);
            // Windows のメモ帳などが付ける BOM は、javac がエラーにするので外す（行と列は変わらない）
            if (code.startsWith("\uFEFF")) code = code.substring(1);
            learnerLines.put(name, lineCount(code));
            String className = name.substring(0, name.length() - ".java".length());
            // class の形（public class Hello { ... }）で書いてあれば、包まずにそのまま使う
            boolean wrap = SOURCE.equals("compact") && !declaresTopLevelClass(code, className);
            String wrapped = wrap ? wrapCompact(code, className) : code;
            Path target = src.resolve(name);
            Files.writeString(target, wrapped, StandardCharsets.UTF_8);
            units.add(target);
        }
        for (String name : GIVEN_FILES) {
            Path target = src.resolve(name);
            Files.copy(dir.resolve(name), target);
            units.add(target);
        }
        try (Stream<Path> files = Files.list(dir.resolve(".jq"))) {
            for (Path p : files.filter(p -> p.toString().endsWith(".java")).sorted().toList()) {
                Path target = src.resolve(p.getFileName().toString());
                Files.copy(p, target);
                units.add(target);
            }
        }

        if (!compile(units, out, learnerLines)) {
            System.out.println("クリアコード: なし");
            return;
        }

        Path stdout = tmp.resolve("stdout.txt");
        Path stderr = tmp.resolve("stderr.txt");
        String java = ProcessHandle.current().info().command()
                .orElse(Path.of(System.getProperty("java.home"), "bin", "java").toString());
        Process process = new ProcessBuilder(java, "-Dfile.encoding=UTF-8", "-Dstdout.encoding=UTF-8",
                "-Dstderr.encoding=UTF-8", "-cp", out.toString(), "JqRun")
                .redirectOutput(stdout.toFile())
                .redirectError(stderr.toFile())
                .redirectInput(ProcessBuilder.Redirect.from(emptyFile(tmp).toFile()))
                .start();
        boolean finished = process.waitFor(TIMEOUT_SECONDS, TimeUnit.SECONDS);
        if (!finished) {
            process.destroyForcibly();
            process.waitFor(5, TimeUnit.SECONDS);
        }
        report(Files.readString(stderr, StandardCharsets.UTF_8), !finished);
    }

    static Path emptyFile(Path tmp) throws IOException {
        Path p = tmp.resolve("empty.txt");
        Files.writeString(p, "");
        return p;
    }

    // ------------------------------------------------------------------
    // コンパイル

    static boolean compile(List<Path> units, Path out, Map<String, Integer> learnerLines) throws IOException {
        JavaCompiler compiler = ToolProvider.getSystemJavaCompiler();
        if (compiler == null) {
            System.out.println("コンパイラが見つかりません。JDK 25 を入れてください（JRE では動きません）。");
            return false;
        }
        DiagnosticCollector<JavaFileObject> diagnostics = new DiagnosticCollector<>();
        try (StandardJavaFileManager fm = compiler.getStandardFileManager(diagnostics, null, StandardCharsets.UTF_8)) {
            Iterable<? extends JavaFileObject> objects = fm.getJavaFileObjectsFromPaths(units);
            List<String> options = List.of("-encoding", "UTF-8", "-d", out.toString(), "-proc:none", "-nowarn",
                    "-Xlint:none");
            boolean ok = compiler.getTask(null, fm, diagnostics, options, null, objects).call();
            if (ok) return true;
        }
        System.out.println("コンパイルエラーです。直してから、もう一度 Cmd+Shift+B（java Check.java）を押してください。");
        for (Diagnostic<? extends JavaFileObject> d : diagnostics.getDiagnostics()) {
            if (d.getKind() != Diagnostic.Kind.ERROR) continue;
            String file = d.getSource() == null ? "?" : Path.of(d.getSource().toUri()).getFileName().toString();
            long line = d.getLineNumber();
            Integer last = learnerLines.get(file);
            if (last != null && line > last) line = last; // 包んだときに足した } の行
            String[] message = d.getMessage(Locale.getDefault()).split("\\R");
            System.out.println("JQ-COMPILE " + file + ":" + line + ": " + message[0]);
            for (int i = 1; i < message.length; i++) System.out.println("    " + message[i].strip());
        }
        return false;
    }

    // ------------------------------------------------------------------
    // コンパクトソースを包む（設計書 4-5 と同じ。src/domain/java/wrap.ts を Java に写したもの）。
    // 1行目の頭に「import module java.base; 」、最後の import 文の ; の後ろ（無ければ1行目の頭）に
    // 「final class <ファイル名> {」を足し、最後に改行と } を足す。行の数と位置は変えない

    static String wrapCompact(String src, String className) {
        String head = "import module java.base; ";
        int end = lastImportEnd(src);
        if (end < 0) return head + "final class " + className + " { " + src + "\n}";
        return head + src.substring(0, end + 1) + " final class " + className + " {" + src.substring(end + 1) + "\n}";
    }

    /** 一番外（{ } の外）に class <name> があるか */
    static boolean declaresTopLevelClass(String src, String name) {
        String m = mask(src);
        java.util.regex.Matcher matcher = java.util.regex.Pattern
                .compile("\\bclass\\s+" + java.util.regex.Pattern.quote(name) + "\\b").matcher(m);
        while (matcher.find()) {
            int depth = 0;
            for (int i = 0; i < matcher.start(); i++) {
                if (m.charAt(i) == '{') depth++;
                else if (m.charAt(i) == '}') depth = Math.max(0, depth - 1);
            }
            if (depth == 0) return true;
        }
        return false;
    }

    /** 最後の import 文の ; の位置。無ければ -1（{ } をまたがない） */
    static int lastImportEnd(String src) {
        String m = mask(src);
        int last = -1;
        int i = 0;
        while ((i = m.indexOf("import", i)) >= 0) {
            boolean startOk = i == 0 || !(Character.isLetterOrDigit(m.charAt(i - 1)) || m.charAt(i - 1) == '_'
                    || m.charAt(i - 1) == '$' || m.charAt(i - 1) == '.');
            int after = i + "import".length();
            if (startOk && after < m.length() && Character.isWhitespace(m.charAt(after))) {
                int j = after;
                while (j < m.length() && m.charAt(j) != ';' && m.charAt(j) != '{' && m.charAt(j) != '}') j++;
                if (j < m.length() && m.charAt(j) == ';') last = j;
            }
            i = after;
        }
        return last;
    }

    /** コメントと文字列の中身を空白にする（長さと改行は変えない。src/domain/java/strip.ts と同じ） */
    static String mask(String src) {
        StringBuilder out = new StringBuilder(src.length());
        int n = src.length();
        int i = 0;
        while (i < n) {
            char c = src.charAt(i);
            char next = i + 1 < n ? src.charAt(i + 1) : 0;
            if (c == '/' && next == '/') {
                while (i < n && src.charAt(i) != '\n' && src.charAt(i) != '\r') {
                    out.append(' ');
                    i++;
                }
            } else if (c == '/' && next == '*') {
                out.append("  ");
                i += 2;
                while (i < n && !(src.charAt(i) == '*' && i + 1 < n && src.charAt(i + 1) == '/')) {
                    out.append(blank(src.charAt(i)));
                    i++;
                }
                if (i < n) {
                    out.append("  ");
                    i += 2;
                }
            } else if (c == '"' && src.startsWith("\"\"\"", i)) {
                out.append("\"\"\"");
                i += 3;
                while (i < n && !src.startsWith("\"\"\"", i)) {
                    if (src.charAt(i) == '\\' && i + 1 < n) {
                        out.append(' ').append(blank(src.charAt(i + 1)));
                        i += 2;
                    } else {
                        out.append(blank(src.charAt(i)));
                        i++;
                    }
                }
                if (i < n) {
                    out.append("\"\"\"");
                    i += 3;
                }
            } else if (c == '"' || c == '\'') {
                out.append(c);
                i++;
                while (i < n && src.charAt(i) != c && src.charAt(i) != '\n' && src.charAt(i) != '\r') {
                    if (src.charAt(i) == '\\' && i + 1 < n && src.charAt(i + 1) != '\n' && src.charAt(i + 1) != '\r') {
                        out.append("  ");
                        i += 2;
                    } else {
                        out.append(' ');
                        i++;
                    }
                }
                if (i < n && src.charAt(i) == c) {
                    out.append(c);
                    i++;
                }
            } else {
                out.append(c);
                i++;
            }
        }
        return out.toString();
    }

    static char blank(char c) {
        return c == '\n' || c == '\r' ? c : ' ';
    }

    static int lineCount(String s) {
        int lines = 1;
        for (int i = 0; i < s.length(); i++) if (s.charAt(i) == '\n') lines++;
        if (s.endsWith("\n")) lines--;
        return Math.max(lines, 1);
    }

    // ------------------------------------------------------------------
    // 結果の表示

    static final class Stage {
        int passed;
        int total;
        boolean finished;
        final List<Map<String, Object>> failures = new ArrayList<>();
    }

    static void report(String stderr, boolean timedOut) {
        int count = STAGE_TITLES.length;
        Stage[] stages = new Stage[count + 1];
        for (int i = 0; i <= count; i++) stages[i] = new Stage();
        Map<String, Object> asIs = null;
        boolean done = false;
        boolean limit = false;
        for (String raw : stderr.split("\n")) {
            String line = raw.endsWith("\r") ? raw.substring(0, raw.length() - 1) : raw;
            if (line.startsWith("\u001e")) line = line.substring(1);
            if (!line.startsWith("@@jq ")) continue;
            Object parsed;
            try {
                parsed = new Json(line.substring(5)).value();
            } catch (RuntimeException e) {
                continue;
            }
            if (!(parsed instanceof Map<?, ?> m)) continue;
            @SuppressWarnings("unchecked")
            Map<String, Object> ev = (Map<String, Object>) m;
            String t = String.valueOf(ev.get("t"));
            int stage = num(ev.get("stage"));
            switch (t) {
                case "case" -> {
                    if (stage == 0) asIs = ev;
                    else if (stage <= count && Boolean.FALSE.equals(ev.get("ok"))) stages[stage].failures.add(ev);
                    else if (stage <= count && ev.get("ok") == null && ev.get("error") instanceof Map)
                        stages[stage].failures.add(ev);
                }
                case "check" -> {
                    if (stage >= 1 && stage <= count && Boolean.FALSE.equals(ev.get("ok"))) stages[stage].failures.add(ev);
                }
                case "stage" -> {
                    if (stage >= 1 && stage <= count) {
                        stages[stage].passed = num(ev.get("passed"));
                        stages[stage].total = num(ev.get("total"));
                        stages[stage].finished = true;
                    }
                }
                case "done" -> done = true;
                case "limit" -> limit = true;
                default -> {}
            }
        }

        if (asIs != null) {
            String actual = asIs.get("actual") instanceof String s ? crlf(s) : "";
            if (!actual.isEmpty()) {
                System.out.println("--- " + LEARNER_FILES[0] + " の出力 ---");
                System.out.print(actual.endsWith("\n") ? actual : actual + "\n");
                System.out.println("---");
            }
            if (asIs.get("error") instanceof Map<?, ?> e) System.out.println("例外: " + errorText(e));
        }

        int passed = 0;
        boolean chain = true;
        boolean detailShown = false;
        for (int i = 1; i <= count; i++) {
            Stage s = stages[i];
            boolean ok = s.finished && s.total >= 1 && s.passed == s.total;
            String head = "[" + i + "/" + count + "] " + STAGE_TITLES[i - 1] + " ";
            System.out.println(head + ".".repeat(Math.max(3, 34 - width(head))) + " " + (ok ? "PASS" : "FAIL"));
            if (ok && chain) passed++;
            else chain = false;
            if (!ok && !detailShown) {
                detailShown = true;
                if (!s.failures.isEmpty()) printFailure(s.failures.get(0));
                else if (!s.finished && timedOut)
                    System.out.println("      時間切れ（" + TIMEOUT_SECONDS + "秒）。終わらないくりかえしが無いか見てください。");
                else if (!s.finished && limit)
                    System.out.println("      出力が多すぎるので止めました（2,000行・10万文字まで）。");
                else if (!s.finished && !done) System.out.println("      途中で止まりました。");
            }
        }
        System.out.println("クリアコード: " + (passed == 0 ? "なし" : clearCode(PROJECT, passed, count, REV)));
        System.out.println("アプリの手元課題の画面に、クリアコード（またはこの出力まるごと）を貼ってください。");
    }

    static void printFailure(Map<String, Object> ev) {
        Object name = ev.get("name");
        System.out.println("      " + ("case".equals(ev.get("t")) ? "ケース" : "テスト") + "「" + name + "」");
        if (ev.get("error") instanceof Map<?, ?> e) {
            System.out.println("      例外: " + errorText(e));
            return;
        }
        printBlock("期待", ev.get("expected"));
        printBlock("実際", ev.get("actual"));
    }

    static void printBlock(String label, Object value) {
        if (!(value instanceof String raw)) return;
        String s = crlf(raw);
        if (s.isEmpty()) {
            System.out.println("      " + label + ": （何も出ていません）");
            return;
        }
        if (!s.contains("\n") || s.indexOf('\n') == s.length() - 1) {
            System.out.println("      " + label + ": " + s.strip());
            return;
        }
        System.out.println("      " + label + ":");
        for (String line : s.split("\n")) System.out.println("        " + line);
    }

    /** Windows の println の改行（\r\n）を \n にそろえる（表示だけ。判定は JqText が同じことをする） */
    static String crlf(String s) {
        return s.replace("\r\n", "\n");
    }

    static String errorText(Map<?, ?> e) {
        Object line = e.get("line");
        Object file = e.get("file");
        return e.get("type") + (line instanceof Number && file != null ? "（" + file + ":" + num(line) + "）" : "");
    }

    static int num(Object o) {
        return o instanceof Number n ? n.intValue() : 0;
    }

    /** 表示の幅（全角は2） */
    static int width(String s) {
        int w = 0;
        for (int i = 0; i < s.length(); i++) w += s.charAt(i) < 0x1100 ? 1 : 2;
        return w;
    }

    // ------------------------------------------------------------------
    // クリアコード（設計書 6-7。src/domain/project/clearCode.ts と同じ計算）

    static String clearCode(String project, int passed, int total, int rev) {
        return "JQ1-" + project + "-" + passed + "/" + total + "-" + checkChars(project, passed, total, rev);
    }

    static String checkChars(String project, int passed, int total, int rev) {
        int h = 0x811c9dc5;
        for (byte b : (project + "|" + passed + "|" + total + "|" + rev).getBytes(StandardCharsets.UTF_8)) {
            h ^= b & 0xff;
            h *= 0x01000193;
        }
        long v = Integer.toUnsignedLong(h) % (36L * 36 * 36 * 36);
        String s = Long.toString(v, 36).toUpperCase(Locale.ROOT);
        return "0".repeat(4 - s.length()) + s;
    }

    // ------------------------------------------------------------------
    // 判定の行の JSON を読む小さな道具（オブジェクト・配列・文字列・数・true/false/null）

    static final class Json {
        private final String s;
        private int i;

        Json(String s) {
            this.s = s;
        }

        Object value() {
            skip();
            char c = s.charAt(i);
            if (c == '{') {
                i++;
                Map<String, Object> m = new LinkedHashMap<>();
                skip();
                if (s.charAt(i) == '}') {
                    i++;
                    return m;
                }
                while (true) {
                    skip();
                    String k = string();
                    skip();
                    i++; // :
                    m.put(k, value());
                    skip();
                    if (s.charAt(i++) == '}') return m;
                }
            }
            if (c == '[') {
                i++;
                List<Object> l = new ArrayList<>();
                skip();
                if (s.charAt(i) == ']') {
                    i++;
                    return l;
                }
                while (true) {
                    l.add(value());
                    skip();
                    if (s.charAt(i++) == ']') return l;
                }
            }
            if (c == '"') return string();
            if (s.startsWith("true", i)) {
                i += 4;
                return Boolean.TRUE;
            }
            if (s.startsWith("false", i)) {
                i += 5;
                return Boolean.FALSE;
            }
            if (s.startsWith("null", i)) {
                i += 4;
                return null;
            }
            int start = i;
            while (i < s.length() && "+-0123456789.eE".indexOf(s.charAt(i)) >= 0) i++;
            return Double.parseDouble(s.substring(start, i));
        }

        private String string() {
            StringBuilder sb = new StringBuilder();
            i++; // "
            while (true) {
                char c = s.charAt(i++);
                if (c == '"') return sb.toString();
                if (c != '\\') {
                    sb.append(c);
                    continue;
                }
                char e = s.charAt(i++);
                switch (e) {
                    case 'n' -> sb.append('\n');
                    case 'r' -> sb.append('\r');
                    case 't' -> sb.append('\t');
                    case 'b' -> sb.append('\b');
                    case 'f' -> sb.append('\f');
                    case 'u' -> {
                        sb.append((char) Integer.parseInt(s.substring(i, i + 4), 16));
                        i += 4;
                    }
                    default -> sb.append(e);
                }
            }
        }

        private void skip() {
            while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++;
        }
    }

    static void deleteAll(Path root) {
        try (Stream<Path> walk = Files.walk(root)) {
            walk.sorted(Comparator.reverseOrder()).forEach(p -> p.toFile().delete());
        } catch (IOException e) {
            // 一時フォルダが残っても判定には関係しない
        }
    }
}
