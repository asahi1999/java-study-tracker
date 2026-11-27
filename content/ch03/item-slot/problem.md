---
id: ch03.item-slot
rev: 1
type: predict
title: 何番目の持ち物？
chapter: 3
part: 1
order: 20
concepts: [array]
minutes: 2
optional: true
source: compact
inputMode: choice
choices:
  - "金貨\n3\n地図\n"
  - "薬\n3\n地図\n"
  - "金貨\n2\n地図\n"
reviewed: false
---

## 問題

勇者の持ち物を配列にした。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

配列の番号は 0 から数える。`items[1]` は前から2つ目。

## 解説

`items` の番号は `0` が薬、`1` が金貨、`2` が鍵。`items[2] = "地図";` で、鍵が地図に変わる。
`items.length` は中身の数なので 3。最後の番号（2）とは1つずれる。
