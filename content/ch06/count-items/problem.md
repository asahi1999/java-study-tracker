---
id: ch06.count-items
rev: 1
type: fill
title: 種類ごとに数える
chapter: 6
part: 2
order: 60
concepts: [map, wrapper]
minutes: 2
goal: アイテムが種類ごとに数えられる
source: class
stdin: "薬 金貨 薬 鍵 金貨 金貨\n"
judge:
  mode: output
  cases:
    - name: 6つ拾った
      stdin: "薬 金貨 薬 鍵 金貨 金貨\n"
    - name: 3つ拾った
      stdin: "鍵 鍵 薬\n"
reviewed: false
---

## 問題

拾ったアイテムの名前が、空白で区切って1行で入力される。種類ごとの個数を `counts`（キーが名前、値が個数）に数える。

今は `counts.put(item, 1);` なので、何個拾っても 1 になる。この行を書きかえて、今までの個数に 1 を足した数を入れる。入力が `薬 金貨 薬 鍵 金貨 金貨` のとき、できあがりはこうなる（並びは `TreeMap` のキーの順）。

```text
薬 x2
金貨 x3
鍵 x1
```

判定では、別の入力でも確かめる。

## ヒント1

初めて拾った物は、まだ `counts` にキーが無い。そのときの「今までの個数」は 0。

## ヒント2

キーが無いときに `get` を使うと `null` が返り、`+ 1` のところで止まる。

## ヒント3

カード「名前で引く表 Map」の、キーが無いときに代わりの値を返すメソッドで、今までの個数を引く。それに 1 を足して `put` する。

## 解説

`counts.put(item, counts.getOrDefault(item, 0) + 1);` で、無ければ 0、あれば今の数に 1 を足して入れ直す。同じキーの `put` は上書きなので、キーは増えない。
`counts.get(item) + 1` だと、初めての物で `null` に 1 を足そうとして `NullPointerException` になる。
