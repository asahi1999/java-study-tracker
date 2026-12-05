---
id: ch08.sort-ranking
rev: 1
type: implement
title: ランキングの順に並べる
chapter: 8
part: 2
order: 60
concepts: [comparator, method-ref]
minutes: 3
goal: 記録がランキングの順に並ぶ
source: class
judge:
  mode: tests
reviewed: false
---

## 問題

記録の List を、ランキングの順に並べかえる `sortRanking` を書く。ランキングの順は、点数の大きい順。同じ点数なら、勇者の名前の順（ケン → ミナ → ユウ）。

渡された List そのものを並べかえる（何も返さない）。`main` で並べると、こうなる。

```text
90点 ユウ ゴースト
50点 ケン ゴブリン
50点 ミナ スライム
50点 ユウ スライム
30点 ミナ コウモリ
```

判定では、ほかの記録でも `sortRanking` を呼んで確かめる。

## ヒント1

List の `sort` に、Comparator を1つ渡す。Comparator は、点数の並べ方と名前の並べ方を `.` でつないで作る。

## ヒント2

点数は大きい順なので `reversed()` が要る。でも名前は、ふつうの順のまま。前の問題では、最後に付けた `reversed()` が名前の順まで逆にした。

## ヒント3

`reversed()` を付けるのは、点数の Comparator のすぐ後ろ。名前の `thenComparing` は、その後ろにつなぐ。

## 解説

`logs.sort(Comparator.comparingInt(Log::score).reversed().thenComparing(Log::hero));` と書く。`reversed()` が逆にするのは、それより前の「点数の順」だけになる。
`thenComparing` を省くと、50点の3人が元の順（ユウ・ケン・ミナ）のまま残る。`reversed()` を最後に付けると、名前もユウ → ミナ → ケンの逆の順になる。
