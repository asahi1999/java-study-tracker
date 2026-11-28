---
id: ch05.monster-map
rev: 1
type: draw
title: 3体の魔物が動く
chapter: 5
part: 5
order: 160
concepts: [polymorphism, array-2d]
minutes: 3
goal: 迷路で3体の魔物が動く
showcase: true
source: class
render: tiles
tiles: { S: slime, C: chaser, B: bat }
judge:
  mode: output
  cases:
    - name: 3ターン後のマップ
reviewed: false
---

## 問題

第3章の迷路に、性格の違う3体の魔物がいる。動かないスライム（`S`）、追ってくるチェイサー（`C`）、巡回するコウモリ（`B`）。勇者は `(1, 3)` から動かない。

3ターン動かしてから、マップに描く。`// ここに1行` の2か所を書きかえる。

- 動かす: 魔物 `m` を、`next` が返す位置に動かす
- 描く: 魔物 `m` のマスに、`m` の文字 `mark` を書く

できあがりはこうなる。

```text
#########
#...#.B.#
#C#.#.#.#
#@#..S#>#
#########
```

## ヒント1

`monsters` は `Monster[]`。どの魔物も同じ `m.next(hero)` で呼べば、それぞれのクラスの動き方になる。

## ヒント2

`next` は新しい位置を返すだけで、`pos` は変えない。返ってきた位置を、`m` の `pos` に入れ直す。

## ヒント3

マス `(x, y)` は `map[y][x]`。魔物の位置は `m.pos` なので、`.` を2つつないで x と y をたどる。

## 解説

動かすのは `m.pos = m.next(hero);`。同じ1行で、スライムはその場、チェイサーは勇者へ、コウモリは道どおりに動く。描くのは `map[m.pos.y()][m.pos.x()] = m.mark;`。
`m.next(hero);` だけだと、返ってきた位置を捨てるので、だれも動かない。`[x][y]` の順にすると、x が 5 のスライムで、5行しかない `map` をはみ出す。
