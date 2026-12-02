void main() {
    try {
        int n = Integer.parseInt("12O");
        System.out.println(n);
    } catch (Exception e) {
        System.out.println("読めない");
    } catch (NumberFormatException e) {
        System.out.println("数字じゃない");
    }
}
