---
id: ch05.chaser-steps
rev: 1
type: predict
title: チェイサーの足あと
chapter: 5
part: 2
order: 50
concepts: [integer-compare]
minutes: 2
source: class
inputMode: choice
choices:
  - "(3, 3)\n(2, 3)\n(2, 2)\n"
  - "(3, 2)\n(2, 1)\n(2, 1)\n"
  - "(4, 2)\n(4, 1)\n(3, 1)\n"
  - "(5, 3)\n(6, 3)\n(7, 3)\n"
reviewed: false
---

## 問題

勇者は `(2, 1)` にいる。`(4, 3)` のチェイサーを3ターン動かす。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

1ターン目の `Integer.compare(hero.x(), pos.x())` は `Integer.compare(2, 4)`。x がそろうまで、y は動かない。

## 解説

x は 4 → 3 → 2 と、1ターンに1マスずつ勇者に近づく。2ターン目で x がそろうので、3ターン目は y が 3 → 2 になる。
x と y を同時に動かすと思うと `(3, 2)` から始まる。y を先にすると思うと `(4, 2)` から始まる。
