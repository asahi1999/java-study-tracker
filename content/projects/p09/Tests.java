package com.example.dungeon;

import java.io.IOException;
import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.stereotype.Service;

/**
 * 手元課題 p09 の判定（設計書 6-6）。./mvnw test（VS Code では Cmd+Shift+B）で動く。直さないでください。
 * 自分のアプリを空いているポートで起動し、URL を呼んで段階ごとに確かめ、PASS・FAIL とクリアコードを出す。
 * 自分のクラスは名前で探す（まだ書いていないクラスがあってもコンパイルできるように）。
 * 段階が FAIL でも、このテストは失敗にしない（結果は下の JQ-CHECK の行で見る）。
 * workspace-build が設定の部分を書き換えて作る
 */
class JqStagesTest {
    // @@CONFIG-BEGIN（workspace-build が書き換える）
    static final String PROJECT = "p09";
    static final int REV = 1;
    static final String CONTENT = "0";
    static final String[] STAGE_TITLES = {"1", "2", "3", "4", "5", "6"};
    // @@CONFIG-END

    static final String FORMAT = "2";
    static final String PACKAGE = "com.example.dungeon.";

    /** 段階の中の1件の確かめが合わなかった */
    static final class Fail extends RuntimeException {
        final String name;
        final String expected;
        final String actual;

        Fail(String name, String expected, String actual) {
            super(name, null, false, false);
            this.name = name;
            this.expected = expected;
            this.actual = actual;
        }
    }

    interface StageCheck {
        void run() throws Exception;
    }

    HttpClient http;
    String base;

    @Test
    void stages() {
        List<StageCheck> checks = List.of(
                this::stageHello, this::stageHero, this::stageMap,
                this::stageScores, this::stageService, this::stageTest);
        Fail[] fails = new Fail[checks.size()];
        ConfigurableApplicationContext ctx = null;
        String startError = null;
        try {
            ctx = SpringApplication.run(DungeonWebApplication.class,
                    "--server.port=0", "--spring.main.banner-mode=off", "--logging.level.root=WARN");
            base = "http://localhost:" + ctx.getEnvironment().getProperty("local.server.port");
            http = HttpClient.newBuilder()
                    .version(HttpClient.Version.HTTP_1_1)
                    .connectTimeout(Duration.ofSeconds(5))
                    .build();
        } catch (Throwable t) {
            startError = describe(t);
        }
        try {
            for (int i = 0; i < checks.size(); i++) {
                if (startError != null) {
                    fails[i] = new Fail("アプリの起動", "起動する", "起動しませんでした（" + startError + "）。上のログの ERROR を見ます");
                    continue;
                }
                try {
                    checks.get(i).run();
                } catch (Fail f) {
                    fails[i] = f;
                } catch (Throwable t) {
                    fails[i] = new Fail("段階" + (i + 1) + " の確かめ", "例外が出ない", describe(t));
                }
            }
        } finally {
            if (ctx != null) ctx.close();
        }
        report(fails);
    }

    // ------------------------------------------------------------------
    // 段階ごとの確かめ

    void stageHello() throws Exception {
        Resp r = get("/api/hello");
        expectStatus("GET /api/hello", r);
        expect("GET /api/hello の文字", "ようこそ、ダンジョンへ！", r.body.strip());
    }

    void stageHero() throws Exception {
        Map<String, Object> hero = object("GET /api/hero", get("/api/hero"));
        expect("GET /api/hero の name", "勇者", text(hero.get("name")));
        expect("GET /api/hero の hp", "30", text(hero.get("hp")));
        expect("GET /api/hero の maxHp", "30", text(hero.get("maxHp")));
    }

    void stageMap() throws Exception {
        for (int floor = 1; floor <= 2; floor++) {
            String url = "/api/maps/" + floor;
            Map<String, Object> map = object("GET " + url, get(url));
            expect("GET " + url + " の floor", String.valueOf(floor), text(map.get("floor")));
            expect("GET " + url + " の rows", String.join("\n", Floors.rows(floor)) + "\n", lines(map.get("rows")));
        }
    }

    void stageScores() throws Exception {
        postScore("ユウ", 40);
        postScore("ミナ", 25);
        expect("GET /api/scores（登録した順）", "[ユウ 40, ミナ 25]", scores("GET /api/scores", get("/api/scores")));
    }

    void stageService() throws Exception {
        Class<?> service = findClass("ScoreService", "段階5 の ScoreService");
        expect("ScoreService に @Service", "付いている", service.isAnnotationPresent(Service.class) ? "付いている" : "付いていない");
        Class<?> controller = findClass("ScoreController", "段階4 の ScoreController");
        boolean injected = false;
        for (Constructor<?> c : controller.getDeclaredConstructors()) {
            for (Class<?> p : c.getParameterTypes()) if (p == service) injected = true;
        }
        expect("ScoreController のコンストラクタで ScoreService を受け取る", "受け取る", injected ? "受け取る" : "受け取っていない");
        for (Field f : controller.getDeclaredFields()) {
            if (Collection.class.isAssignableFrom(f.getType()))
                expect("スコアの List は ScoreService が持つ", "ScoreController に List が無い",
                        "ScoreController に「" + f.getName() + "」がある");
        }
        postScore("リク", 12);
        postScore("ケン", 9);
        postScore("サラ", 9);
        postScore("ジン", 30);
        expect("GET /api/ranking（歩数の少ない順に3件。同じ歩数は先に登録した順）", "[ケン 9, サラ 9, リク 12]",
                scores("GET /api/ranking", get("/api/ranking")));
        expect("GET /api/scores（ランキングを出しても、登録した順のまま）", "[ユウ 40, ミナ 25, リク 12, ケン 9, サラ 9, ジン 30]",
                scores("GET /api/scores", get("/api/scores")));
    }

    void stageTest() throws Exception {
        Class<?> test = findClass("ScoreServiceTest", "ScoreServiceTest");
        List<Method> tests = new ArrayList<>();
        List<Method> before = new ArrayList<>();
        for (Method m : test.getDeclaredMethods()) {
            if (m.isAnnotationPresent(Test.class)) tests.add(m);
            if (m.isAnnotationPresent(BeforeEach.class)) before.add(m);
        }
        expect("ScoreServiceTest の @Test のメソッド", "1つ以上", tests.isEmpty() ? "ありません" : "1つ以上");
        Path source = Path.of("src/test/java/com/example/dungeon/ScoreServiceTest.java");
        String code = Files.exists(source) ? Files.readString(source) : "";
        expect("ScoreServiceTest で assertEquals を使う", "使う", code.contains("assertEquals") ? "使う" : "使っていない");
        expect("ScoreServiceTest で top3 を呼ぶ", "呼ぶ", code.contains("top3") ? "呼ぶ" : "呼んでいない");
        for (Method m : tests) {
            String result = "通る";
            try {
                Constructor<?> k = test.getDeclaredConstructor();
                k.setAccessible(true);
                Object target = k.newInstance();
                for (Method b : before) {
                    b.setAccessible(true);
                    b.invoke(target);
                }
                m.setAccessible(true);
                m.invoke(target);
            } catch (InvocationTargetException e) {
                result = describe(e.getCause());
            }
            expect("ScoreServiceTest の " + m.getName() + "()", "通る", result);
        }
    }

    // ------------------------------------------------------------------
    // 道具

    record Resp(int status, String type, String body) {
    }

    Resp get(String path) throws IOException, InterruptedException {
        return send(HttpRequest.newBuilder(URI.create(base + path)).GET());
    }

    Resp post(String path, String json) throws IOException, InterruptedException {
        return send(HttpRequest.newBuilder(URI.create(base + path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8)));
    }

    Resp send(HttpRequest.Builder b) throws IOException, InterruptedException {
        HttpResponse<String> r = http.send(b.timeout(Duration.ofSeconds(10)).build(),
                HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        return new Resp(r.statusCode(), r.headers().firstValue("Content-Type").orElse(""), r.body());
    }

    void postScore(String name, int steps) throws IOException, InterruptedException {
        String what = "POST /api/scores（" + name + " " + steps + "歩）";
        Map<String, Object> got = object(what, post("/api/scores", "{\"name\":\"" + name + "\",\"steps\":" + steps + "}"));
        expect(what + " の返す JSON", name + " " + steps, text(got.get("name")) + " " + text(got.get("steps")));
    }

    static void expect(String name, String expected, String actual) {
        if (!expected.equals(actual)) throw new Fail(name, expected, actual);
    }

    static void expectStatus(String what, Resp r) {
        if (r.status == 200) return;
        String why = switch (r.status) {
            case 404 -> "この URL を受け持つメソッドがありません";
            case 405 -> "GET と POST の取り違え";
            case 400 -> "送った JSON や URL の値を読めません";
            case 415 -> "@RequestBody の付け忘れか、受け取る型の違い";
            case 500 -> "メソッドの中で例外が出ました。上のログを見ます";
            default -> "";
        };
        throw new Fail(what + " の状態", "200", r.status + (why.isEmpty() ? "" : "（" + why + "）"));
    }

    @SuppressWarnings("unchecked")
    static Map<String, Object> object(String what, Resp r) {
        expectStatus(what, r);
        Object v = json(what, r);
        if (v instanceof Map<?, ?> m) return (Map<String, Object>) m;
        throw new Fail(what + " の JSON", "{ … }（record 1つ）", shorten(r.body));
    }

    static String scores(String what, Resp r) {
        expectStatus(what, r);
        Object v = json(what, r);
        if (!(v instanceof List<?> list)) throw new Fail(what + " の JSON", "[ … ]（List）", shorten(r.body));
        List<String> out = new ArrayList<>();
        for (Object o : list) {
            if (o instanceof Map<?, ?> m) out.add(text(m.get("name")) + " " + text(m.get("steps")));
            else out.add(text(o));
        }
        return out.toString();
    }

    static Object json(String what, Resp r) {
        if (!r.type.contains("json"))
            throw new Fail(what + " の形", "JSON", (r.type.isEmpty() ? "形の分からない" : r.type) + "「" + shorten(r.body) + "」");
        try {
            return new Json(r.body).value();
        } catch (RuntimeException e) {
            throw new Fail(what + " の JSON", "読める JSON", shorten(r.body));
        }
    }

    static String text(Object v) {
        if (v == null) return "（無し）";
        if (v instanceof Double d && d == Math.rint(d)) return String.valueOf(d.longValue());
        return String.valueOf(v);
    }

    static String lines(Object v) {
        if (!(v instanceof List<?> list)) return text(v);
        StringBuilder sb = new StringBuilder();
        for (Object o : list) sb.append(text(o)).append('\n');
        return sb.toString();
    }

    static Class<?> findClass(String simpleName, String what) {
        try {
            return Class.forName(PACKAGE + simpleName);
        } catch (ClassNotFoundException e) {
            throw new Fail(what, "クラス " + simpleName + " がある", "見つかりません");
        }
    }

    static String describe(Throwable t) {
        Throwable root = t;
        while (root.getCause() != null && root.getCause() != root) root = root.getCause();
        String message = root.getMessage();
        return root.getClass().getSimpleName() + (message == null ? "" : ": " + shorten(message));
    }

    static String shorten(String s) {
        String one = s.strip().replace("\n", " ");
        return one.length() > 200 ? one.substring(0, 200) + "…" : one;
    }

    // ------------------------------------------------------------------
    // 結果（java/workspace/Check.java と同じ形。アプリが JQ-CHECK・[n/N]・クリアコード の行を読む）

    static void report(Fail[] fails) {
        int count = STAGE_TITLES.length;
        System.out.println();
        System.out.println("JQ-CHECK " + FORMAT + " " + PROJECT + " rev" + REV + " content " + CONTENT);
        int passed = 0;
        boolean chain = true;
        boolean detailShown = false;
        for (int i = 1; i <= count; i++) {
            Fail f = fails[i - 1];
            boolean ok = f == null;
            String head = "[" + i + "/" + count + "] " + STAGE_TITLES[i - 1] + " ";
            System.out.println(head + ".".repeat(Math.max(3, 34 - width(head))) + " " + (ok ? "PASS" : "FAIL"));
            if (ok && chain) passed++;
            else chain = false;
            if (!ok && !detailShown) {
                detailShown = true;
                System.out.println("      テスト「" + f.name + "」");
                printBlock("期待", f.expected);
                printBlock("実際", f.actual);
            }
        }
        System.out.println("クリアコード: " + (passed == 0 ? "なし" : clearCode(PROJECT, passed, count, REV)));
        System.out.println("アプリの手元課題の画面に、クリアコード（またはこの出力まるごと）を貼ってください。");
        System.out.println();
    }

    static void printBlock(String label, String s) {
        if (s.isEmpty()) {
            System.out.println("      " + label + ": （何もありません）");
            return;
        }
        if (!s.contains("\n") || s.indexOf('\n') == s.length() - 1) {
            System.out.println("      " + label + ": " + s.strip());
            return;
        }
        System.out.println("      " + label + ":");
        for (String line : s.split("\n")) System.out.println("        " + line);
    }

    /** 表示の幅（全角は2） */
    static int width(String s) {
        int w = 0;
        for (int i = 0; i < s.length(); i++) w += s.charAt(i) < 0x1100 ? 1 : 2;
        return w;
    }

    // クリアコード（設計書 6-7。src/domain/project/clearCode.ts・java/workspace/Check.java と同じ計算）
    static String clearCode(String project, int passed, int total, int rev) {
        int h = 0x811c9dc5;
        for (byte b : (project + "|" + passed + "|" + total + "|" + rev).getBytes(StandardCharsets.UTF_8)) {
            h ^= b & 0xff;
            h *= 0x01000193;
        }
        long v = Integer.toUnsignedLong(h) % (36L * 36 * 36 * 36);
        String s = Long.toString(v, 36).toUpperCase(Locale.ROOT);
        return "JQ1-" + project + "-" + passed + "/" + total + "-" + "0".repeat(4 - s.length()) + s;
    }

    // ------------------------------------------------------------------
    // JSON を読む小さな道具（java/workspace/Check.java と同じ）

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
}
