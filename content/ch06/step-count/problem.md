---
id: ch06.step-count
rev: 1
type: implement
title: 近い順に広げる
chapter: 6
part: 5
order: 150
concepts: [deque, array-2d]
minutes: 3
goal: 階段までの歩数が分かる
optional: true
source: class
judge:
  mode: tests
reviewed: false
---

## 問題

スタートから各マスまで、最短で何歩かを数える。`dist[y][x]` にマス `(x, y)` までの歩数を入れる。まだ分からないマスと壁は `-1`。

**ArrayDeque（順番待ちの行列）**

- `Deque<Pos> queue = new ArrayDeque<>();` … 空の行列を作る
- `queue.offer(p)` … 行列の最後に並ばせる。`queue.poll()` … 先頭から1つ取り出す。`queue.isEmpty()` … 空か

スタート（0 歩）を並ばせてから、行列が空になるまで、こうくりかえす。

1. 先頭のマス `p` を取り出す
2. `p` の上下左右のマス `(nx, ny)` のうち、壁でなく、まだ `-1` のマスに、`p` の歩数 + 1 を書く
3. そのマスを行列に並ばせる

近いマスから順に取り出されるので、最初に書いた歩数が最短になる。2 と 3 を `// ここに書く` に書く。`main` の迷路では、こう出る。

```text
階段まで 12 歩
```

判定では、`distances` をほかのマスや別の迷路でも呼んで確かめる。

## ヒント1

`nx`・`ny` は、`p` から `i` の向きに1マス進んだマス。迷路の文字は `map[ny][nx]`、歩数は `dist[ny][nx]`。

## ヒント2

階段 `>` も通れるマス。「床か」ではなく「壁でないか」で調べる。

## ヒント3

`if` の条件は「壁でない」と「まだ `-1`」を `&&` でつなぐ。中で、`dist[ny][nx]` に `p` の歩数より1多い数を入れ、`new Pos(nx, ny)` を行列に並ばせる。

## 解説

`if (map[ny][nx] != '#' && dist[ny][nx] == -1)` の中で、`dist[ny][nx] = dist[p.y()][p.x()] + 1;` と `queue.offer(new Pos(nx, ny));`。`-1` のマスだけ書くので、同じマスを2回並ばせない。
壁を調べないと、外側の壁の向こうの `-1` 番を読んではみ出す。並ばせ忘れると、スタートの隣までしか広がらない。
