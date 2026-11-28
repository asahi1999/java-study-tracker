---
id: ch04.record-equals
rev: 1
type: card
title: record と null
chapter: 4
part: 5
order: 130
concepts: [record, object-equals, null-value]
minutes: 3
source: class
reviewed: false
---

## 説明

**record**

マップの上の位置 `(x, y)` のように、値をまとめて持つだけのクラスは、`record` で短く書ける。

```java
record Pos(int x, int y) {
}
```

- これだけで、フィールド・コンストラクタ・`toString`・`equals` がそろう
- 値を読むときは `p.x()`・`p.y()`。`( )` が要る
- `println` すると `Pos[x=1, y=1]` の形で出る
- フィールドは、あとから変えられない。動かすときは、新しい `Pos` を作る

**== と equals**

- `==` は「同じオブジェクトか」を比べる。`new Pos(2, 1)` を2回書くと、中身が同じでも別のオブジェクトなので `false`
- `equals` は「中身が同じか」を比べる。record の `equals` は、最初から中身を比べる
- 自分で書いたクラスの `equals` は、上書きしないと `==` と同じ。上書きの仕方は第6章
- 第2章で文字列を `equals` で比べたのも、同じ理由

**null**

`null` は「どのオブジェクトも指していない」という値。`Monster m = null;` と書ける。

- 値を入れる前のフィールドや、`new Monster[3]` で作った配列の中身は、`null`
- `null` の変数で `m.name` や `m.attack(...)` を使うと、`NullPointerException` という例外で止まる
- 使う前に `m == null` で調べる。`null` との比べ方は `==`

下のコードの `new Pos(2, 1)` を `new Pos(1, 2)` に変えてみる。
