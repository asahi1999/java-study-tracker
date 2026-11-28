---
id: ch04.same-hero
rev: 1
type: predict
title: 同じ勇者？
chapter: 4
part: 1
order: 30
concepts: [new-object, class]
minutes: 2
source: class
inputMode: choice
choices:
  - "20\n15\n"
  - "30\n25\n"
  - "15\n15\n"
reviewed: true
---

## 問題

`leader` には勇者 `yu` を入れた。`copy` には `yu` の名前と HP を写した。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

勇者は `new` を書いた数だけいる。このコードで `new Hero()` は何回出てくるか。

## 解説

`Hero leader = yu;` は勇者を作らない。`leader` と `yu` は同じ勇者を指すので、`leader.hp` を減らすと `yu.hp` も 20 になる。
`copy` は `new` で作った別の勇者。20 を写してから 5 減らしても、`yu` は 20 のまま。
