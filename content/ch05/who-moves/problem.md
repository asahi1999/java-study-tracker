---
id: ch05.who-moves
rev: 1
type: predict
title: だれが動いた？
chapter: 5
part: 1
order: 30
concepts: [polymorphism, override]
minutes: 2
source: class
inputMode: choice
choices:
  - "スライム x=2\nコウモリ x=4\n石像 x=6\n"
  - "スライム x=2\nコウモリ x=2\n石像 x=6\n"
  - "スライム x=4\nコウモリ x=4\n石像 x=8\n"
reviewed: false
---

## 問題

スライム・コウモリ・石像を `Monster[]` に並べて、2ターン動かす。石像は `Monster` をそのまま `new` で作った。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

`next` を上書きしているのは、どのクラスか。`m.next(hero)` で動くのは、`m` に入っているオブジェクトのクラスの `next`。

## 解説

`next` を上書きしたのは `Bat` だけ。コウモリは2ターンで x が 2 から 4 になる。配列の型が `Monster` でも、中身がコウモリなら `Bat` の `next` が動く。
スライムは `next` を書いていないので、親の `Monster` の `next`（その場にいる）が動く。石像も同じ。上書きは、親のメソッドそのものを書きかえるわけではない。
