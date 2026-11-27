---
id: ch03.draw-map
rev: 1
type: draw
title: マップを描く
chapter: 3
part: 2
order: 70
concepts: [array-2d, nested-loop]
minutes: 3
goal: 迷路のマップが出る
showcase: true
source: compact
render: tiles
judge:
  mode: output
  cases:
    - name: 迷路のマップ
reviewed: false
---

## 問題

迷路のマップを `map` に読みこみ、勇者 `@` を置いた。まだ何も出ていない。`// ここに書く` に、`map` を全部描くコードを書く。できあがりはこうなる。

```text
#########
#@..#...#
#.#.#.#.#
#.#...#>#
#########
```

## ヒント1

第2章の「ループの中のループ」と同じ形。外側で行（`y`）、内側でその行の文字（`x`）をくりかえす。

## ヒント2

行の数は `map.length`、1行の文字の数は `map[y].length`。マップの数字を直接書かなくてよい。

## ヒント3

内側のループでは `print` で1マスずつ横に並べる。1行を出し終えたら、改行だけを出す。

## 解説

外側の `for` が行、内側の `for` が文字。`map[y][x]` を `print` で並べ、行の終わりに `println()` で改行する。
1行を `new String(map[y])` で文字列に戻して `println` してもよい。
