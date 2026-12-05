import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;

// p07 の段階ごとのテスト。ファイルは章のフォルダの .jq/work/ の中だけに書き、終わったら消す。
// 学習者の save.txt には書かないが、学習者のコードが save.txt に書いてしまっても、終わったら元に戻す
final class JqProblemTests extends JqTests {
    static final Path WORK = Path.of(".jq", "work");
    static final Path REAL_SAVE = Path.of("save.txt");

    static Path file(String name, String text) throws IOException {
        Path f = WORK.resolve(name);
        if (text != null) Files.writeString(f, text);
        return f;
    }

    static String read(Path f) throws IOException {
        return Files.exists(f) ? Files.readString(f) : "（ファイルができていない）";
    }

    @Override
    void run(int stage) {
        byte[] before = null;
        try {
            if (Files.exists(REAL_SAVE)) before = Files.readAllBytes(REAL_SAVE);
            Files.createDirectories(WORK);
            runStage(stage);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        } finally {
            try {
                // 中身が変わったときだけ書き戻す（変わっていなければ学習者の save.txt に触らない）
                if (before == null) Files.deleteIfExists(REAL_SAVE);
                else if (!Files.exists(REAL_SAVE) || !java.util.Arrays.equals(before, Files.readAllBytes(REAL_SAVE)))
                    Files.write(REAL_SAVE, before);
                if (Files.isDirectory(WORK)) {
                    try (var s = Files.list(WORK)) {
                        for (Path p : s.toList()) Files.deleteIfExists(p);
                    }
                    Files.deleteIfExists(WORK);
                }
            } catch (IOException e) {
                // 片づけに失敗しても判定には関係しない
            }
        }
    }

    void runStage(int stage) {
        switch (stage) {
            case 1 -> {
                check("toText: アサヒ HP25 金貨40 位置(3, 1)",
                        () -> SaveGame.toText(new Player("アサヒ", 25, 40, 3, 1)),
                        "name=アサヒ\nhp=25\ngold=40\nx=3\ny=1\n");
                check("toText: ユウ HP7 金貨0 位置(10, 2)", () -> SaveGame.toText(new Player("ユウ", 7, 0, 10, 2)),
                        "name=ユウ\nhp=7\ngold=0\nx=10\ny=2\n");
                check("save: 渡された file に書く（save.txt と決めて書かない）", () -> {
                    Path f = file("save1.txt", null);
                    SaveGame.save(f, new Player("アサヒ", 25, 40, 3, 1));
                    return Files.exists(f);
                }, true);
                check("save: ファイルの中身は toText と同じ", () -> {
                    Path f = file("save2.txt", null);
                    SaveGame.save(f, new Player("ミナ", 18, 120, 4, 6));
                    return read(f);
                }, "name=ミナ\nhp=18\ngold=120\nx=4\ny=6\n");
                check("save: 2回セーブすると、後の中身だけが残る", () -> {
                    Path f = file("save3.txt", null);
                    SaveGame.save(f, new Player("ミナ", 18, 120, 4, 6));
                    SaveGame.save(f, new Player("ミナ", 18, 130, 5, 6));
                    return read(f);
                }, "name=ミナ\nhp=18\ngold=130\nx=5\ny=6\n");
            }
            case 2 -> {
                check("load: name=アサヒ hp=25 gold=40 x=3 y=1 のファイル",
                        () -> SaveGame.load(file("load1.txt", "name=アサヒ\nhp=25\ngold=40\nx=3\ny=1\n")),
                        new Player("アサヒ", 25, 40, 3, 1));
                check("load: 行の順番が違っても、名前で読む",
                        () -> SaveGame.load(file("load2.txt", "gold=99\ny=4\nname=ミナ\nx=2\nhp=12\n")),
                        new Player("ミナ", 12, 99, 2, 4));
                check("load: 無い値は、はじめの値（HP 30・金貨 0・位置 (1, 1)）",
                        () -> SaveGame.load(file("load3.txt", "name=ケン\ngold=5\n")), new Player("ケン", 30, 5, 1, 1));
                check("load: save したファイルを load すると、同じ勇者に戻る", () -> {
                    Path f = file("load4.txt", null);
                    SaveGame.save(f, new Player("ユウ", 9, 300, 7, 8));
                    return SaveGame.load(f);
                }, new Player("ユウ", 9, 300, 7, 8));
            }
            case 3 -> {
                check("parseLine: hp=25 は [hp, 25]", () -> SaveGame.parseLine("hp=25", 2),
                        new String[] { "hp", "25" });
                check("parseLine: name=アサヒ は [name, アサヒ]（名前は数でなくてよい）",
                        () -> SaveGame.parseLine("name=アサヒ", 1), new String[] { "name", "アサヒ" });
                checkThrows("parseLine: gold=12O（数じゃない）は BrokenSaveException", BrokenSaveException.class,
                        () -> SaveGame.parseLine("gold=12O", 3));
                checkThrows("parseLine: y（= が無い）は BrokenSaveException", BrokenSaveException.class,
                        () -> SaveGame.parseLine("y", 5));
                check("parseLine: 例外に、行の番号と中身が入る", () -> {
                    try {
                        SaveGame.parseLine("x=three", 4);
                        return "例外が起きなかった";
                    } catch (BrokenSaveException e) {
                        return e.lineNo + " " + e.line;
                    }
                }, "4 x=three");
                checkOutput("load: 壊れた行を、何行目かと中身で報告する", "",
                        () -> SaveGame.load(file("broken1.txt", "name=アサヒ\nhp=25\ngold=12O\nx=3\ny\n")),
                        "3行目が壊れている: gold=12O\n5行目が壊れている: y\n");
                check("load: 壊れた行があっても止まらず、読めた値で勇者を作る",
                        () -> SaveGame.load(file("broken2.txt", "name=アサヒ\nhp=25\ngold=12O\nx=3\ny\n")),
                        new Player("アサヒ", 25, 0, 3, 1));
                checkOutput("load: 1行目が壊れている", "",
                        () -> SaveGame.load(file("broken3.txt", "name\nhp=8\n")), "1行目が壊れている: name\n");
                checkOutput("load: 壊れた行が無ければ、何も出さない", "",
                        () -> SaveGame.load(file("good.txt", "name=ユウ\nhp=9\ngold=300\nx=7\ny=8\n")), "");
            }
            default -> { }
        }
    }
}
