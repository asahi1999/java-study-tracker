---
id: ch08.remove-if
rev: 1
type: predict
title: 消えたのはどれ？
chapter: 8
part: 1
order: 20
concepts: [lambda, list-lambda]
minutes: 2
source: class
inputMode: choice
choices:
  - "30点\n80点\n50点\n3 件\n"
  - "0点\n0点\n20点\n3 件\n"
  - "80点\n50点\n2 件\n"
reviewed: false
---

## 問題

6回の戦いの点数から、`removeIf` で一部を消して、残りを出す。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

`removeIf` は、ラムダが `true` を返した物を**消す**。30 は `30 < 30` になる。

## 解説

`s < 30` が `true` になる 0・0・20 が消え、30・80・50 が元の順のまま残る。30 は 30 より小さくないので残る。
`forEach` は、残った3つを前から1つずつラムダに渡す。最後の `size()` は 3。
