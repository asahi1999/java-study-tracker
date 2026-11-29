---
id: ch03.count-walls
rev: 1
type: implement
title: 壁を数えるメソッド
chapter: 3
part: 3
order: 105
concepts: [method, return, for-each]
minutes: 3
goal: 行の壁の数が返る
optional: true
source: compact
judge:
  mode: tests
expectError:
  kind: compile
  dex: cannot-find-symbol
reviewed: false
---

## 問題

1行ぶんのマス `char[] row` を受け取り、壁 `#` の数を返すメソッド `countWalls` を作る。`main` はもう `countWalls(row)` を呼んでいるが、メソッドが無いので、コンパイルエラーになる。

`// ここに countWalls を書く` を書きかえて、メソッドを1から書く。

- 名前は `countWalls`。引数は `char[]` が1つ
- 数を `println` で出すのではなく、`int` で返す

`main` の `#..+.#` なら `壁は 2 マス` と出る。判定では、`countWalls` を直接呼んで、いろいろな行で返す値を確かめる。

## ヒント1

1行目は「返す型・名前・( 引数 )」の順。返すのは数なので、型は `int`。

## ヒント2

中身は、前の「return が足りない」の `main` で壁を数えたのと同じ形。数える変数を `0` で作り、拡張 `for` で1マスずつ見る。

## ヒント3

`return` は、ループが全部終わってから書く。ループの中に書くと、最初のマスを見ただけで終わる。

## 解説

`int countWalls(char[] row)` の中で、`#` のたびに数を1つ増やし、最後に `return` で返す。
`void` にして中で `println` すると、`main` の `"壁は " + countWalls(row)` が「`void` は使えない」のエラーになる。返した値は、呼んだ側で自由に使える。
