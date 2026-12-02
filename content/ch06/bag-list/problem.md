---
id: ch06.bag-list
rev: 1
type: implement
title: 持ち物の一覧
chapter: 6
part: 1
order: 40
concepts: [list, for]
minutes: 3
goal: 持ち物に番号が付いて並ぶ
source: class
judge:
  mode: tests
reviewed: false
---

## 問題

持ち物の一覧を出すメソッド `show` を書く。List の順に、1 から番号を付けて1行ずつ出す。持ち物が1つも無いときは `持ち物なし` とだけ出す。

`main` は、3つ持っているときと、何も持っていないときに `show` を呼ぶ。できあがりはこうなる。

```text
1. 薬
2. 金貨
3. 剣
持ち物なし
```

判定では、ほかの持ち物（1つだけ など）でも `show` を呼んで確かめる。

## ヒント1

番号は 1 から、List の番号は 0 から。どちらも `for` の同じ `i` から作れる。

## ヒント2

空かどうかは、カード「持ち物を List に入れる」のメソッドで調べられる。空のときは `for` が1回も回らない。

## ヒント3

`for` は `i` を 0 から `bag.size()` の手前まで回し、`i` 番の物を出す。番号は `i` そのものではない。空のときの `if` は、`for` の前に書く。

## 解説

`for (int i = 0; i < bag.size(); i++)` で回し、`(i + 1) + ". " + bag.get(i)` を出す。空のときは `bag.isEmpty()` が `true` になる。
`i + ". "` のままだと番号が 0 から始まる。空かどうかを `for` の中で調べても、空のときは `for` の中に入らないので何も出ない。
