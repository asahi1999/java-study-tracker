---
id: ch08.top3
rev: 1
type: implement
title: 上位3件のランキング
chapter: 8
part: 3
order: 100
concepts: [stream, comparator, stream-result]
minutes: 3
goal: 上位3件のランキングが出る
showcase: true
source: class
judge:
  mode: tests
reviewed: true
---

## 問題

記録から、ランキングの上位3件を返す `top3` を書く。ランキングの順は、前の部品の `sortRanking` と同じ（点数の大きい順。同じ点数なら勇者の名前の順）。記録が3件より少ないときは、あるだけ返す。

渡された List は変えない（並べかえない）。今は空の List を返している。できあがりはこうなる。

```text
== ランキング ==
1位 ユウ 90点 ゴースト
2位 ミナ 80点 ゴブリン
3位 ユウ 70点 コウモリ
```

判定では、ほかの記録でも `top3` を呼んで確かめる。

## ヒント1

`logs.sort(…)` は、渡された List そのものを並べかえてしまう。Stream なら、元の List は変わらない。

## ヒント2

流れの中で並べる作業と、前から3つだけ通す作業を使う。並べ方は `sortRanking` で書いた Comparator と同じ。

## ヒント3

`logs.stream()` から始めて、`sorted` → `limit` の順につなぎ、最後に List にする。`sorted` の `( )` に Comparator を渡す。

## 解説

`return logs.stream().sorted(並べ方).limit(3).toList();` の形。並べ方は `Comparator.comparingInt(Log::score).reversed().thenComparing(Log::hero)`。`limit(3)` は、3件より少なければ、あるだけ通す。
`limit` を `sorted` より先に置くと、並べる前の先頭の3件だけを並べることになる。`logs.sort` を使うと、渡された List の順番まで変わる（`List.of` の List なら例外で止まる）。
