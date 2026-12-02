class SaveFile implements AutoCloseable {
    String name;

    SaveFile(String name) {
        this.name = name;
        System.out.println(name + " を開いた");
    }

    @Override
    public void close() {
        System.out.println(name + " を閉じた");
    }
}

public class Main {
    public static void main(String[] args) {
        try (SaveFile f = new SaveFile("セーブ1")) {
            System.out.println("読む");
            int gold = Integer.parseInt("12O");
            System.out.println("金貨 " + gold);
        } catch (NumberFormatException e) {
            System.out.println("壊れている");
        } finally {
            System.out.println("おわり");
        }
    }
}
