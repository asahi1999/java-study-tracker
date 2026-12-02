---
id: ch07.who-catches
rev: 1
type: predict
title: どこで捕まる？
chapter: 7
part: 3
order: 100
concepts: [try-catch, throw]
minutes: 2
optional: true
source: class
inputMode: choice
choices:
  - "足した 10\nロードできない\n足した 5\n合計 15\nおわり\n"
  - "足した 10\n合計 10\nおわり\n"
  - "足した 10\nロードできない\nおわり\n"
reviewed: false
---

## 問題

`load` でセーブデータの数を足す。2つ目の `2O` の最後は、英字のオー。`load` の中には try が無い。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

`load` の中で捕まえなかった例外は、`load` をそこで終わらせて、呼んだ側へ伝わる。

## 解説

`2O` の `parseInt` で例外が起き、`load` はそこで終わる。`足した 2O` も `return` も動かない。
例外は `main` へ伝わり、`main` の catch が捕まえる。`合計` の行も飛ばされ、catch のあとは try の後ろの `おわり` へ進む。
「どこまで動いた？」と違い、`for` は try の外（`load` の中）にあるので、3つ目の `5` は読まれない。
