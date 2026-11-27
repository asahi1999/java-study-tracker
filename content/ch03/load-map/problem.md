---
id: ch03.load-map
rev: 1
type: fill
title: 1マスずつ写す
chapter: 3
part: 2
order: 70
concepts: [to-char-array, array-2d]
minutes: 2
goal: マップが読みこめる
source: compact
render: tiles
judge:
  mode: output
  cases:
    - name: 読みこんだマップ
reviewed: true
---

## 問題

文字列の配列 `rows` のマップを、`char[][]` の `map` に1マスずつ写したい。`map` は `new char[行の数][1行の文字の数]` で、マスの数だけ先に作ってある。今は、どのマスも `?` になっている。`'?'` を書きかえて、`rows` の同じ場所の文字を入れる。できあがりはこうなる。

```text
#########
#@..#...#
#.#.#.#.#
#.#...#>#
#########
```

## ヒント1

写す先は `map[y][x]`。写す元は、`rows` の `y` 番の文字列の、`x` 番の文字。

## ヒント2

`rows[y]` は `String`。配列ではないので、`[x]` では取り出せない。

## ヒント3

文字列から1文字を取り出すメソッドは、カード「2次元配列のマップ」にある。番号は `x` を渡す。

## 解説

`rows[y].charAt(x)` で、`y` 番の行の、`x` 番の文字が取り出せる。ループが全部のマスを回るので、1文字ずつ入る。
1行まとめて写すなら、`map[y] = rows[y].toCharArray();` でもよい。
