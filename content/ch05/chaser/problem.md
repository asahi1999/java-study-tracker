---
id: ch05.chaser
rev: 1
type: implement
title: 追ってくる魔物
chapter: 5
part: 2
order: 40
concepts: [integer-compare, override]
minutes: 3
goal: チェイサーが勇者に近づく
source: class
judge:
  mode: output
  cases:
    - name: 2体のチェイサー
reviewed: false
---

## 問題

チェイサーは、毎ターン勇者に1マス近づく。動き方の決まりはこう。

- x が勇者とそろっていなければ、x の向きに1マス進む
- x がそろっていたら、y の向きに1マス進む
- x も y もそろっていたら、その場にいる

向きを決めるには `Integer.compare(a, b)` を使う。`a` が小さいと `-1`、同じなら `0`、大きいと `1` を返す。たとえば `Integer.compare(3, 6)` は `-1`。

`Chaser` の `next` の `return pos;` を書きかえる。勇者は `(3, 2)` から動かない。できあがりはこうなる。

```text
ターン 1: A (5, 4) B (2, 1)
ターン 2: A (4, 4) B (3, 1)
ターン 3: A (3, 4) B (3, 2)
ターン 4: A (3, 3) B (3, 2)
```

## ヒント1

A は x が 6、勇者は 3。`Integer.compare(3, 6)` は `-1` なので、x に `-1` を足すと勇者に1マス近づく。

## ヒント2

x がそろっていないときは、x だけ動かした `Pos` をすぐに `return` する。そのあとに書いた行は、x がそろっているときだけ動く。

## ヒント3

`Integer.compare` の1つ目に勇者の値、2つ目に自分の値を渡す。結果が `0` でないかを `if` で調べる。y のほうも同じ形で書く。

## 解説

`Integer.compare(hero.x(), pos.x())` が、x を進める向き（-1・0・1）になる。0 でなければ、x にそれを足した `Pos` を返す。0 なら、y で同じことをする。
引数を逆にすると向きも逆になり、勇者から遠ざかる。x と y を一度に動かすと、ななめに進んでしまう。
