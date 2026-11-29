---
id: ch04.chest-class
rev: 1
type: implement
title: 宝箱のクラスを作る
chapter: 4
part: 2
order: 65
concepts: [class, field, constructor, this, instance-method]
minutes: 3
goal: 宝箱のクラスができる
optional: true
source: class
judge:
  mode: tests
expectError:
  kind: compile
  dex: cannot-find-symbol
allowExtra:
  - api: Chest
    reason: ひな形の main は、学習者がこれから書く Chest を使う（ひな形のままはコンパイルエラーの問題）
  - api: Chest#label
    reason: 同じ。label は学習者がこれから書くメソッド
reviewed: false
---

## 問題

宝箱のクラス `Chest` を、1から書く。`main` はもう `Chest` を使っているが、クラスが無いので、コンパイルエラーになる。`// ここに Chest のクラスを書く` を書きかえる。

- フィールド: 中身の名前 `String item`、金貨の数 `int gold`
- コンストラクタ: `new Chest("薬", 30)` のように、中身の名前・金貨の数の順で受け取り、フィールドに入れる
- メソッド `label()`: `薬（金貨 30）` の形の文字列を返す（`println` はしない）

`main` を動かすと、こう出る。

```text
薬 30
鍵（金貨 0）
```

判定では、いろいろな宝箱を作って、フィールドと `label()` の値を直接確かめる。

## ヒント1

`class Chest { }` の `{ }` の中に、フィールド2つ・コンストラクタ・メソッドの順で書く。カード「コンストラクタとメソッド」の `Monster` が手本になる。

## ヒント2

コンストラクタは、クラスと同じ名前で、戻り値の型を書かない。引数とフィールドが同じ名前なら、フィールドのほうに `this.` を付ける。

## ヒント3

`label()` は文字列を返すので、型は `String`。`item` と `gold` を `+` でつないで `return` する。`（金貨 ` のあとの空白も忘れない。

## 解説

フィールド・コンストラクタ（`this.item = item;`）・`String label()` の3つで、宝箱が1つずつ自分の中身を持つ。
`this.` を付けないと、フィールドは `null` と `0` のまま。`label()` を `void` にすると、`main` の `println(key.label())` がエラーになる。
