---
id: ch06.lists
rev: 1
type: card
title: 持ち物を List に入れる
chapter: 6
part: 1
order: 10
concepts: [list, generics, wrapper]
minutes: 3
source: class
reviewed: false
---

## 説明

勇者がアイテムを拾う。第3章の配列は、作るときに長さが決まる。拾うたびに1つずつ増える持ち物には向かない。

あとから足したり消したりできる入れ物が **List**。

```java
List<String> bag = new ArrayList<>();
bag.add("薬");
```

- `List<String>` … 文字列を並べる List。`< >` の中に、入れる物の型を書く（**型引数**）
- `new ArrayList<>()` … 中身が空の List を作る。右の `< >` の中は、左と同じなので省いてよい
- `List` は `java.util` にある。ファイルの先頭に `import java.util.List;` のように書く（`String` や `Math` は書かなくてよい）

**よく使うメソッド**

- `add(x)` … 最後に足す。`size()` … いくつ入っているか（配列の `length` の代わり）
- `get(i)` … i 番を取る。配列と同じく 0 から数える。`set(i, x)` … i 番を x に替える
- `remove(i)` … i 番を消す。後ろの物が1つずつ前に詰まる
- `contains(x)` … x が入っているか（`true`・`false`）。`indexOf(x)` … x が何番にあるか。無ければ `-1`
- `isEmpty()` … 空か。`clear()` … 全部消す
- `println(bag)` で `[薬, 金貨]` のように中身が出る。拡張 `for` も配列と同じように使える

**List.of**

`List.of("薬", "剣")` で、中身の決まった List をすぐ作れる。ただし、あとから `add` や `remove` はできない（実行すると例外で止まる）。

**int は Integer と書く**

`< >` の中には `int` や `char` を書けない。代わりに `Integer`・`Character` と書く（**ラッパークラス**）。`List<Integer> gold` に `gold.add(30)` と書けば、`30` は自動で `Integer` になる。取り出すときも、`int g = gold.get(0);` と書けば自動で `int` に戻る。

下のコードは、拾ったアイテムを List に入れる。`bag.add("剣");` を足してみる。
