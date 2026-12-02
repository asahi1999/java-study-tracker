---
id: ch07.skip-rest
rev: 1
type: predict
title: どこまで動いた？
chapter: 7
part: 1
order: 20
concepts: [try-catch, parse-int]
minutes: 2
source: class
inputMode: choice
choices:
  - "読む 10\n足した\n読む 2O\n壊れている\n合計 10\n"
  - "読む 10\n足した\n読む 2O\n壊れている\n読む 5\n足した\n合計 15\n"
  - "読む 10\n足した\n読む 2O\n壊れている\n足した\n読む 5\n足した\n合計 15\n"
reviewed: false
---

## 問題

セーブデータの3つの数を足す。2つ目の `2O` の最後は、英字のオー。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

try の中で例外が起きた文から先は、どうなるか。catch が終わったあとは、どこへ進むか。

## 解説

`2O` の `parseInt` で例外が起き、その後ろの「足した」は飛ばされる。catch で「壊れている」を出したあと、`for` の次の回へ進む。
`total` に足されたのは 10 と 5 なので、合計は 15。
