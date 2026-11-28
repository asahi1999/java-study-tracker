---
id: ch05.directions
rev: 1
type: card
title: 向きを enum で表す
chapter: 5
part: 4
order: 90
concepts: [enum, enum-values]
minutes: 3
source: class
allowExtra:
  - api: Dir
    reason: 説明のコードの Dir は、1つ目のコードと下の例（Example.java）で宣言している
reviewed: true
---

## 説明

決まった道を巡回する魔物を作る。道は「右・右・左・左」のような向きの並び。向きを `"R"` のような文字列で持つと、`"r"` や `"Right"` と打ち間違えても、エラーにならない。

決まった値だけを持つ型を作るのが **enum**。

```java
enum Dir {
    UP, RIGHT, DOWN, LEFT
}
```

- `Dir.UP` のように、型の名前と `.` で値を書く。`Dir` 型の変数には、この4つの値しか入らない。打ち間違えるとコンパイルエラー
- `println` すると、`UP` のように名前が出る。`d.name()` でも同じ名前の文字列が取れる
- `d.ordinal()` … 書いた順の番号。配列と同じく 0 から数える（`UP` が 0、`LEFT` が 3）
- `Dir.values()` … 全部の値を、書いた順に並べた配列
- enum の値どうしは `==` で比べてよい（同じ値は、いつも同じオブジェクト）

**switch と enum**

`switch` の `case` には、`Dir.` を付けずに `UP` とだけ書く。4つの値を全部書けば、`default` は要らない。1つでも足りないと、`switch` 式はコンパイルエラーになる。

**record のメソッド**

record の `{ }` の中にも、メソッドを書ける。中では、`x`・`y` とそのまま書くと、その record の値になる。

```java
record Pos(int x, int y) {
    Pos move(Dir d) {
        return switch (d) {
            case UP -> new Pos(x, y - 1);
            // RIGHT・DOWN・LEFT も同じ形で書く
        };
    }
}
```

`hero.move(Dir.UP)` で、1マス上の `Pos` が返る。`hero` そのものは変わらない。

下のコードの `Dir.RIGHT` を `Dir.LEFT` に変えてみる。
