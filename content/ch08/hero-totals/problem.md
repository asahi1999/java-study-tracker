---
id: ch08.hero-totals
rev: 1
type: implement
title: 勇者ごとの合計
chapter: 8
part: 5
order: 150
concepts: [grouping-by, stream]
minutes: 3
goal: 勇者ごとの合計点が並ぶ
optional: true
source: class
judge:
  mode: tests
reviewed: false
---

## 問題

勇者ごとの点数の合計を、Map（キーが勇者の名前、値が合計）にして返す `totals` を書く。Map は勇者の名前の順に並べる（`TreeMap`）。

ただし、0点の記録（逃げた戦い）は数に入れない。0点の記録しか無い勇者は、Map に入れない。今は空の Map を返している。できあがりはこうなる。

```text
ミナ 130点
ユウ 90点
```

判定では、ほかの記録でも `totals` を呼んで確かめる。

## ヒント1

勇者ごとにまとめて足すのは、カード「キーごとにまとめる groupingBy」の `groupingBy` と `summingInt`。

## ヒント2

0点の記録を足しても合計は変わらない。困るのは、0点の記録しか無いケンが、`ケン=0` として Map に入ること。まとめる前に、0点の記録を流れから外す。

## ヒント3

`filter` は `collect` より前に置く。`groupingBy` の3つ目には、数えるまとめ方ではなく、点数を足すまとめ方を渡す（値が `Integer` になるのはそちら）。

## 解説

`filter(l -> l.score() > 0)` のあとに、`collect(Collectors.groupingBy(Log::hero, TreeMap::new, Collectors.summingInt(Log::score)))` をつなぐ。
`filter` が無いと、ケンが `ケン=0` で入る。`TreeMap::new` を省くと、キーの順に並ぶとは限らない Map になる。`counting()` にすると値が `Long` になり、`Integer` の Map に入らない。
