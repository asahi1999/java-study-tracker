---
id: ch07.try-catch
rev: 1
type: card
title: 壊れた数字を捕まえる
chapter: 7
part: 1
order: 10
concepts: [parse-int, try-catch]
minutes: 3
source: class
reviewed: false
---

## 説明

セーブデータは、ファイルに書いた文字の並び。`"30"` は数ではなく文字列なので、計算に使うには `int` に直す。

```java
int hp = Integer.parseInt("30");
```

- `Integer.parseInt(文字列)` … 数字の文字列を `int` にする
- 数字でない文字があると、`NumberFormatException` という例外で止まる（図鑑 No.11「数字じゃない」）。`"12O"`（最後は英字のオー）・`"7.5"`・`""`（空の文字列）でも止まる

**try と catch**

止まると困るところは、`try` の `{ }` で囲む。その例外が起きたときにすることは、すぐ後ろの `catch` の `{ }` に書く。これを、例外を**捕まえる**という。

```java
try {
    int hp = Integer.parseInt(text);
    System.out.println("HP " + hp);
} catch (NumberFormatException e) {
    System.out.println("読めない");
}
```

- try の中で例外が起きると、その文から先の try の中は飛ばして、catch に移る
- catch が終わると、止まらずに catch の後ろへ進む
- 例外が起きなければ、catch の中は動かない
- `catch ( )` には、捕まえる例外の型と、変数の名前（ここでは `e`）を書く。`e.getClass().getSimpleName()` で、その型の名前が取れる

本物の Java には、例外の説明の文を取る `getMessage()` もある。このアプリでは、ブラウザと手元で中身が変わることがあるので使わない。

下のコードは、3つの文字列を数にして2倍する。`"7"` を `"7.5"` に変えてみる。
