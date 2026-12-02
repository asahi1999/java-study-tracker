---
id: ch06.pick-items
rev: 1
type: fill
title: アイテムを拾う
chapter: 6
part: 1
order: 20
concepts: [list]
minutes: 2
goal: 拾った物が持ち物に並ぶ
easy: true
source: class
judge:
  mode: output
  cases:
    - name: 通路を歩く
reviewed: true
---

## 問題

勇者が通路 `floor` を左から右へ歩き、落ちている物を拾う。`!` は薬、`$` は金貨。拾った物は `bag` の最後に足していく。

金貨を拾うところは書いてある。2か所を書きかえる。

- `// ここに1行` … 薬を `bag` に足す
- `0` … 持ち物の数

できあがりはこうなる。

```text
[薬, 金貨, 金貨, 薬]
持ち物 4 個
```

## ヒント1

金貨を拾う行が手本になる。足す物の文字列だけが違う。

## ヒント2

持ち物の数は、List に今いくつ入っているか。配列の `length` は List には無い。

## ヒント3

List の数を返すメソッドは、カード「持ち物を List に入れる」の「よく使うメソッド」の最初の項目にある。

## 解説

薬は `bag.add("薬");` で最後に足す。数は `bag.size()`。配列と違い、List は足すたびに長くなる。
`bag.length()` と書くと、そんなメソッドは無いのでエラーになる。`bag.add(c)` は、文字列の List に `char` を入れようとするのでエラーになる。
