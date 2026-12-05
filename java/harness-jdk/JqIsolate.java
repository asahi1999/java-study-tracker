import java.io.IOException;
import java.io.InputStream;
import java.io.PrintStream;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;

/**
 * 実行の単位ごとに状態を新しくする（JDK 版。コードレビュー 2〜4a H-1）。
 * 単位ごとに新しいクラスローダーで、JDK のもの以外のクラス（学習者・配るファイル・テスト・ハーネス）を読み直し、
 * その中の JqRun.unit を呼ぶ。static なフィールドや static な Scanner は、単位ごとに初めから作られる
 * （「java Main.java」で1回ずつ動かすのと同じ）。「ソースファイルのまま実行」（JqCheck.java）でも
 * クラスのバイト列をクラスローダーから読めることを JDK 25 で確かめた。
 */
final class JqIsolate {
    private JqIsolate() {}

    static String unit(int k, String carry) {
        PrintStream out = System.out;
        PrintStream err = System.err;
        InputStream in = System.in;
        try {
            Method m = Class.forName("JqRun", true, new Fresh(JqIsolate.class.getClassLoader()))
                    .getDeclaredMethod("unit", int.class, String.class);
            m.setAccessible(true);
            return (String) m.invoke(null, k, carry);
        } catch (InvocationTargetException e) {
            throw new IllegalStateException("判定の単位 " + k + " が止まった", e.getCause());
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        } finally {
            System.out.flush();
            System.err.flush();
            System.setOut(out);
            System.setErr(err);
            System.setIn(in);
        }
    }

    /** 親と同じ場所から読めるクラスを、自分で定義し直す（親に先に聞かない）。JDK のクラスは親に任せる */
    private static final class Fresh extends ClassLoader {
        private final ClassLoader parent;

        Fresh(ClassLoader parent) {
            super(parent);
            this.parent = parent;
        }

        @Override
        protected Class<?> loadClass(String name, boolean resolve) throws ClassNotFoundException {
            synchronized (getClassLoadingLock(name)) {
                Class<?> c = findLoadedClass(name);
                if (c != null) return c;
                Class<?> shared = parent.loadClass(name);
                if (shared.getClassLoader() != parent) return shared;
                try (InputStream s = parent.getResourceAsStream(name.replace('.', '/') + ".class")) {
                    if (s == null) return shared;
                    byte[] b = s.readAllBytes();
                    c = defineClass(name, b, 0, b.length);
                } catch (IOException e) {
                    throw new ClassNotFoundException(name, e);
                }
                if (resolve) resolveClass(c);
                return c;
            }
        }
    }
}
