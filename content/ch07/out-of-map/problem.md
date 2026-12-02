---
id: ch07.out-of-map
rev: 1
type: fill
title: マップの外の位置
chapter: 7
part: 3
order: 90
concepts: [throw, custom-exception]
minutes: 2
goal: マップの外の x を知らせる
source: class
judge:
  mode: output
  cases:
    - name: 4行のセーブデータ
reviewed: false
---

## 問題

セーブデータの `x=3` は、勇者の横の位置。マップの横は 0〜8 なので、それより外の値は壊れている。

`readX` は値を数にして返す。値がマップの外のときは、`BrokenSaveException` を投げるようにする。`main` は、投げられた例外を捕まえて報告する。できあがりはこうなる。

```text
x は 3
2行目はマップの外: x=12
3行目はマップの外: x=-1
x は 8
```

## ヒント1

マップの外かどうかは、`x` が 0 より小さいか、8 より大きいか。

## ヒント2

外のときは、自分で例外を投げる。`BrokenSaveException` を作るときに渡すものは、そのコンストラクタの `( )` を見る。

## ヒント3

`if` の中に `throw new` で始まる文を書く。`( )` には `lineNo` と `line` を、コンストラクタと同じ順に渡す。

## 解説

`if (x < 0 || x > 8)` の中で `throw new BrokenSaveException(lineNo, line);` と書く。投げると `return x;` は動かず、`main` の catch に移る。
`x > 8` だけだと、`x=-1` が通ってしまう。`x >= 8` にすると、端の `x=8` までマップの外になる。
`new` を書き忘れると、`BrokenSaveException(…)` というメソッドを探して `cannot find symbol` になる。
