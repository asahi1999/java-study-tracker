---
id: ch08.sort-order
rev: 1
type: predict
title: 逆になるのはどこまで？
chapter: 8
part: 2
order: 50
concepts: [comparator, method-ref]
minutes: 2
source: class
inputMode: choice
choices:
  - "70 ミナ\n50 ユウ\n50 ケン\n30 ミナ\n"
  - "70 ミナ\n50 ケン\n50 ユウ\n30 ミナ\n"
  - "30 ミナ\n50 ケン\n50 ユウ\n70 ミナ\n"
reviewed: true
---

## 問題

点数で並べ、同じ点数なら名前で並べ、最後に `reversed()` を付けた。このコードを実行すると、何が出るか。選ぶ。

名前の順は、ケン → ミナ → ユウ（五十音順）。

## ヒント1

`reversed()` は、それより前につないだ並べ方の全部を逆にする（カード「並べ方を渡す Comparator」）。まず、`reversed()` を付ける前の順を書き出してみる。

## 解説

`reversed()` の前は「点数の小さい順、同じ点数なら名前の順」（30 ミナ・50 ケン・50 ユウ・70 ミナ）。`reversed()` がこの全部を逆にするので、点数は大きい順、同じ50点の2人は名前の逆の順（ユウ → ケン）になる。
`reversed()` が点数だけに効くと思うと、50点の2人はケン → ユウの順に見える。
