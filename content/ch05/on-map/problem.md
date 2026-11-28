---
id: ch05.on-map
rev: 1
type: fill
title: 宝箱をマップに置く
chapter: 5
part: 3
order: 80
concepts: [interface, polymorphism]
minutes: 3
goal: 勇者と宝箱が部屋に並ぶ
source: class
render: tiles
judge:
  mode: output
  cases:
    - name: 宝箱が2つの部屋
expectError:
  kind: compile
  dex: unimplemented-abstract
reviewed: false
---

## 問題

マップに置けるものは、interface `OnMap` の約束を守る。位置を返す `where()` と、マップの文字を返す `mark()` の2つ。`Hero` はもう約束を守っている。

宝箱 `Chest` にも `implements OnMap` を付けたが、メソッドをまだ書いていないので、コンパイルエラーになる。`// ここに2つのメソッド` を書きかえる。宝箱の文字は `&`。できあがりはこうなる。

```text
#######
#@...&#
#.....#
#..&..#
#######
```

## ヒント1

`main` は、勇者も宝箱も `OnMap` として、`where()` と `mark()` だけを呼んでいる。この2つを `Chest` に書けば、同じ `for` で描ける。

## ヒント2

`Hero` の2つのメソッドが手本になる。名前・`( )`・戻り値の型を、`OnMap` に書いた形とそろえる。

## ヒント3

先頭の `public` も写す。`where()` は宝箱のフィールドを返す。`mark()` は `'&'` を返す。

## 解説

`public Pos where()` で `pos` を、`public char mark()` で `'&'` を返す。約束のメソッドがそろうと、エラーが消える。
`public` を付けないと `cannot implement`（実装できない）のエラーになる。続く `weaker access privileges` は「`public` より狭い」という意味。interface のメソッドは、いつも `public` だから。
