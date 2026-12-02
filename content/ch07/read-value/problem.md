---
id: ch07.read-value
rev: 1
type: implement
title: 壊れた行で投げる
chapter: 7
part: 4
order: 120
concepts: [throw, custom-exception, try-catch]
minutes: 3
goal: 壊れ方を1つの例外にまとめる
source: class
judge:
  mode: tests
expectError:
  kind: exception
  dex: number-format
  type: java.lang.NumberFormatException
reviewed: false
---

## 問題

`readValue` は、セーブデータの1行 `名前=値` から、値を `int` で返す。今は、壊れた行で Java の例外がそのまま出る。

- `=` が無い行（`x` など）… `parts[1]` で `ArrayIndexOutOfBoundsException`
- 値が数字じゃない行（`gold=12O` など）… `parseInt` で `NumberFormatException`

どちらの壊れ方でも、代わりに `BrokenSaveException` を投げるようにする。作るときには、行の番号 `lineNo` と行の中身 `line` を渡す。`NumberFormatException` は、捕まえて、catch の中で `BrokenSaveException` を投げ直す（catch の中にも `throw` を書ける）。

`main` は、セーブデータの3つの行を順に読む。2つ目の `gold=12O` で例外を捕まえるので、3つ目の `x=3` は読まない。できあがりはこうなる。

```text
30
2行目が壊れている: gold=12O
```

判定では、ほかの行（`=` の無い行、マイナスの値 など）でも `readValue` を呼んで確かめる。

## ヒント1

壊れ方は2通り。`=` が無いことは、`split` のあとの `parts` で分かる。数字じゃないことは、`parseInt` を動かすと分かる。

## ヒント2

`=` が無いと、`parts.length` が 2 にならない。`parseInt` が投げる `NumberFormatException` は、try と catch で捕まえる。どちらのときも `BrokenSaveException` を投げる。

## ヒント3

`parts.length` を `if` で調べて、`throw` する。そのあと、`return Integer.parseInt(…)` を try で囲み、catch の中でも `throw` する。

## 解説

`if (parts.length != 2)` で投げ、`return Integer.parseInt(parts[1]);` を try で囲んで、`catch (NumberFormatException e)` の中で `throw new BrokenSaveException(lineNo, line);` と書く。
壊れ方を1つの独自の例外にまとめると、呼ぶ側は catch 1つで済み、セーブデータの何行目が、どんな中身だったかも分かる。
`NumberFormatException` だけ捕まえると、`=` の無い行で `ArrayIndexOutOfBoundsException` が出たまま。`=` だけ調べると、数字じゃない行で `NumberFormatException` が出たまま。
