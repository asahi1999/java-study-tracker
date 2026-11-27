---
id: ch03.map-cell
rev: 1
type: predict
title: マスの文字を読む
chapter: 3
part: 2
order: 50
concepts: [array-2d]
minutes: 2
source: compact
inputMode: choice
choices:
  - "$\n>\n4\n5\n"
  - ".\n#\n5\n4\n"
  - "#\n$\n4\n5\n"
reviewed: false
---

## 問題

マップを `char[][]` に読みこんで、いくつかのマスを出す。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

`map[1][2]` は「`y` が 1 の行の、`x` が 2 の文字」。行も文字も 0 から数える。

## 解説

`map[1]` は `rows[1]` の `"#.$.#"`。その2番（前から3つ目）が `$`。`map[2][3]` は `"#..>#"` の3番で `>`。
`map.length` は行の数で 4、`map[0].length` は1行の文字の数で 5。
