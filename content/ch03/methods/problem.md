---
id: ch03.methods
rev: 1
type: card
title: メソッドを作る
chapter: 3
part: 3
order: 80
concepts: [method, return, overload]
minutes: 3
source: compact
render: tiles
reviewed: true
---

## 説明

同じ処理を何度も書くかわりに、名前を付けてまとめる。これが**メソッド**。`main` も、`void main()` という名前のメソッド。

```java
String wall(int width) {
    return "#".repeat(width);
}
```

- `String` … 返す値の型。`int`・`boolean`・`char[]` なども書ける
- `wall` … メソッドの名前
- `(int width)` … **引数**。呼ぶ側から受け取る値。`wall(7)` と呼ぶと、`width` に 7 が入る
- `return 値;` … 値を呼んだところへ返して、メソッドを終わる

呼ぶ側では、返ってきた値を変数に入れたり、そのまま `println` に渡したりする。`String top = wall(7);` のように。受け取らなければ、返した値は捨てられる。

何も返さないメソッドは、型の代わりに `void` と書く。`return;` で途中で終えられる。

引数に渡るのは値のコピー。メソッドの中で引数の変数を書きかえても、呼んだ側の変数は変わらない。ただし配列は、中身ごとコピーされるわけではない。メソッドの中で `map[y][x] = '@';` のように中身を書きかえると、呼んだ側の配列も変わる。

引数の数か型が違えば、同じ名前のメソッドを並べて書ける（**オーバーロード**）。どちらが動くかは、渡した値で決まる。

下のコードは、`wall` を2通りと、部屋を描く `void` のメソッドを作る。`showRoom(7)` を `showRoom(11)` に変えてみる。
