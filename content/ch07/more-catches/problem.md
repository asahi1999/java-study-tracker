---
id: ch07.more-catches
rev: 1
type: card
title: catch を並べる・finally
chapter: 7
part: 2
order: 40
concepts: [multi-catch, finally, try-with-resources]
minutes: 3
source: class
reviewed: true
---

## 説明

**catch を並べる**

try の後ろに、catch をいくつも並べられる。例外が起きると、上の catch から順に型を見て、合った1つだけが動く。

- `ArithmeticException` … 整数を 0 で割った（図鑑 No.10「ゼロ割り」）
- `ArrayIndexOutOfBoundsException` … 配列の番号がはみ出した（図鑑 No.13「配列のはみ出し」）

**例外の親子**

例外もクラスで、第5章の `extends` と同じ親子がある。

- `Exception` … ほとんど全部の例外の親。`catch (Exception e)` は、どの例外も捕まえる
- `RuntimeException` … `Exception` の子。`NumberFormatException`・`ArithmeticException`・`ArrayIndexOutOfBoundsException` は、どれも `RuntimeException` の子（子の子も含めて、ここでは子と呼ぶ）

親の型の catch は、子の型の例外も捕まえる。

**finally**

最後の catch の後ろに `finally` の `{ }` を書くと、例外が起きても起きなくても、最後に必ず動く。後片付けを書く場所。

**try-with-resources**

ファイルのように「使い終わったら閉じる」物は、`try` の `( )` の中で作る。try の `{ }` を出るときに、自動で `close()` が呼ばれる。例外で出るときも、catch に移る前に閉じる。

```java
class SaveFile implements AutoCloseable {
    @Override
    public void close() {
        System.out.println("閉じた");
    }
}

// 使う側（main の中）
try (SaveFile f = new SaveFile()) {
    System.out.println("読む");
}
```

- `AutoCloseable` は、`close()` だけを決めた interface。これを `implements` したクラスなら、try の `( )` で作れる

下のコードは、パーティーの人数で金貨 120 枚を分ける。`"0"` を `"5"` に変えてみる。
