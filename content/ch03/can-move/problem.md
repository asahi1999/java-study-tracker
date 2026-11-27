---
id: ch03.can-move
rev: 1
type: fill
title: 壁には入れない
chapter: 3
part: 4
order: 110
concepts: [method, return, array-2d]
minutes: 2
goal: canMove が壁を見分ける
source: compact
judge:
  mode: output
  cases:
    - name: 4つのマス
reviewed: false
---

## 問題

勇者は壁 `#` のマスには入れない。マス `(x, y)` に入れるかを返すメソッド `canMove` を作る。今は、どのマスでも `true` を返している。

`canMove` の `true` を書きかえて、壁なら `false`、それ以外なら `true` になるようにする。マップは「マップを描く」と同じもの。できあがりはこうなる。

```text
床 (2, 1): true
壁 (0, 1): false
階段 (7, 3): true
壁 (2, 2): false
```

## ヒント1

マス `(x, y)` の文字は `map[y][x]`。`y` が先。

## ヒント2

`return` の後ろには、`true` か `false` になる式を書ける。たとえば `hp > 0` のような比べる式。

## ヒント3

「そのマスの文字が `#` ではない」ときに `true`。比べる記号は「等しくない」を使う。

## 解説

`map[y][x] != '#'` は、壁でなければ `true`、壁なら `false` になる。その値をそのまま `return` で返す。
`map[x][y]` と逆にすると、`(7, 3)` で `map[7]` を読もうとして、行の数（5）をはみ出す。
