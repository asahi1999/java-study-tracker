---
id: ch03.map-edge
rev: 1
type: fill
title: マップの外へ出ない
chapter: 3
part: 4
order: 130
concepts: [array-2d, logic, return]
minutes: 2
goal: 扉の先で止まる
optional: true
source: compact
render: tiles
judge:
  mode: output
  cases:
    - name: 扉のある通路
expectError:
  kind: exception
  dex: array-index
  type: java.lang.ArrayIndexOutOfBoundsException
reviewed: false
---

## 問題

左右の端に扉 `+` がある通路。扉は壁ではないので通れるが、その先はマップの外。今の `canMove` は、外のマスを読もうとして例外で止まる。

`canMove` の2つ目の `if` の `false` を書きかえて、`x` がマップの外なら `false` を返す。上下（`y`）の分は、1つ目の `if` で書いてある。勇者は左へ2回、右へ12回進もうとする。できあがりはこうなる。

```text
###########
+.........@
#.........#
###########
```

## ヒント1

外になるのは、左の端より左と、右の端より右。1つ目の `if` は、上下の外を同じように調べている。

## ヒント2

1行の文字の数は `map.length` ではなく `map[y].length`。`map.length` は行の数。

## ヒント3

`x` の番号は 0 から `map[y].length - 1` まで。その外になる2通りを「または」でつなぐ。

## 解説

`x < 0` が左の外、`x >= map[y].length` が右の外。どちらかなら、`map[y][x]` を読む前に `false` を返す。
`return` したら、その下の行は動かない。だから、範囲の外のマスを読まずにすむ。
