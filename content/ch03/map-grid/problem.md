---
id: ch03.map-grid
rev: 1
type: card
title: 2次元配列のマップ
chapter: 3
part: 2
order: 40
concepts: [array-2d, to-char-array]
minutes: 3
source: compact
render: tiles
reviewed: true
---

## 説明

マップは「行の並び」。1行は「文字の並び」。だから、配列の中に配列を入れる。これが**2次元配列** `char[][]`。

まず、マップを文字列の配列 `rows` で書く。それを1行ずつ `char` の配列にする。

- `"#..>#".toCharArray()` … 文字列を `char` の配列にする
- `rows[y].charAt(x)` … 文字列の `x` 番の文字を1つ取り出す（番号は 0 から）
- `new char[rows.length][]` … 行の数だけの入れものを作る。中の行は、あとで1つずつ入れる

読むときと書くときは `map[y][x]`。**先に `y`（行の番号）、次に `x`（行の中の文字の番号）**。第2章と同じで、左上が `x` 0、`y` 0。

- `map.length` … 行の数
- `map[y].length` … その行の文字の数
- `new String(map[y])`・`String.valueOf(map[y])` … `char` の配列を文字列に戻す

文字列は書きかえられないが、`char[][]` なら `map[1][2] = '@';` のように1マスだけ書きかえられる。勇者を置いたり、歩かせたりできる。

下のコードは、マップを読みこんで、勇者 `@` を置いて描く。`map[1][2]` を `map[2][4]` に変えてみる。
