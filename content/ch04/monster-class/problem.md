---
id: ch04.monster-class
rev: 1
type: fill
title: 魔物を2体作る
chapter: 4
part: 1
order: 20
concepts: [class, field, new-object]
minutes: 2
goal: スライムとコウモリが並ぶ
easy: true
source: class
judge:
  mode: output
  cases:
    - name: 2体の魔物
reviewed: true
---

## 問題

魔物の設計図 `Monster` クラスがある。スライムはもう作ってある。

2体目のコウモリ（HP 6・攻撃 4）の `name`・`hp`・`power` に値を入れる。`// ここに3行` を書きかえる。できあがりはこうなる。

```text
スライム HP 12 攻撃 3
コウモリ HP 6 攻撃 4
```

## ヒント1

今のまま動かすと、出力の2行目は `null HP 0 攻撃 0`。コウモリはできているが、フィールドにまだ何も入っていない。

## ヒント2

スライムに値を入れている3行を読む。`.` の左が、値を入れる相手。

## ヒント3

3行とも `bat.` で始める。`new Monster()` はもう書いてあるので、`Monster bat` はもう書かない。書くと、同じ名前の変数を2回作ることになる。

## 解説

`bat.name = "コウモリ";` のように、`bat.` の後ろにフィールドの名前を書いて値を入れる。
`slime.` に入れると、スライムのほうが書きかわる。`bat` は値の入っていない `null`・`0` のまま残る。
