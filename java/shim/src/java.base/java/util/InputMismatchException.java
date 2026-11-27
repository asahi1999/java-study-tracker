package java.util;

/** 代わりの Scanner（Scanner.java）が、型の合わない字句で投げる例外（JDK と同じ型） */
public class InputMismatchException extends NoSuchElementException {
    public InputMismatchException() {
        super();
    }

    public InputMismatchException(String message) {
        super(message);
    }
}
