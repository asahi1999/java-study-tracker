---
id: ch03.walked-path
rev: 1
type: implement
title: 歩いた道を記録する
chapter: 3
part: 5
order: 150
concepts: [string-builder, method, for-each]
minutes: 3
goal: 歩いた道と歩数が出る
source: compact
judge:
  mode: output
  cases:
    - name: 3通りの歩き方
reviewed: false
---

## 問題

メソッド `walkedPath` を完成させる。勇者は `(x, y)` から `moves` のとおりに歩く。壁に当たる移動はとばす。**歩けた移動の文字だけ**を `path` にためて返す。

`canMove`・`dx`・`dy` は作ってある。`dx(m)`・`dy(m)` は、移動の文字 `m` で `x`・`y` がいくつ変わるかを返す（`R` なら `dx` が 1）。`main` は、3通りの `moves` で呼んで、記録と歩数を出す。

`// ここに書く` に書く。できあがりはこうなる。

```text
RRRDD → RRDD（4 歩）
DDDRR → DD（2 歩）
LURRDDRR → RRDDRR（6 歩）
```

## ヒント1

`moves` の文字を前から1つずつ見る。拡張 `for` と `toCharArray()` が使える。

## ヒント2

1つの移動ごとに、行き先 `x + dx(m)`・`y + dy(m)` を計算して、`canMove` で入れるか確かめる。入れるときだけ、`x` と `y` を行き先に変える。

## ヒント3

`path` に文字を足すのは、実際に動けたときだけ。足すメソッドは、カード「文字をためる StringBuilder」にある。

## 解説

移動ごとに行き先を計算し、`canMove` が `true` のときだけ `x`・`y` を進めて、その文字を `append` する。歩数は、ためた文字の数 `path.length()` と同じになる。
`x`・`y` を進め忘れると、勇者はスタートのまま、まわりのマスばかり調べることになる。
