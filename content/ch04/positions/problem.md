---
id: ch04.positions
rev: 1
type: draw
title: 勇者とスライムを置く
chapter: 4
part: 5
order: 160
concepts: [record, field, array-2d]
minutes: 3
goal: マップに勇者とスライムが並ぶ
showcase: true
source: class
render: tiles
tiles: { S: slime }
judge:
  mode: output
  cases:
    - name: 2体のいるマップ
reviewed: false
---

## 問題

第3章の迷路に、勇者とスライムを置く。勇者の位置は `Pos` の `hero`。スライムは `Monster` で、位置をフィールド `pos`、マップの文字をフィールド `mark`（`'S'`）に持つ。

勇者のマスに `@`、スライムのマスに `mark` を書く。`// ここに2行` を書きかえる。できあがりはこうなる。

```text
#########
#@..#...#
#.#.#.#.#
#.#..S#>#
#########
```

## ヒント1

マス `(x, y)` は `map[y][x]`。`y` が先なのは第3章と同じ。

## ヒント2

record の値は `hero.x()` のように `( )` を付けて読む。

## ヒント3

スライムの位置は、スライムが持つ `Pos`。`.` を2つつないで、`Monster` から `Pos` へ、`Pos` から `x` へとたどる。

## 解説

勇者は `map[hero.y()][hero.x()] = '@';`。スライムは `slime.pos` が `Pos` なので、`slime.pos.y()`・`slime.pos.x()` でマスを決め、`slime.mark` を入れる。
`slime.x()` は書けない。`x()` を持つのは `Pos` で、`Monster` ではないため。
