---
id: ch07.fix-swallow
rev: 1
type: fix
title: だまって飛ばさない
chapter: 7
part: 1
order: 30
concepts: [try-catch]
minutes: 2
easy: true
goal: 壊れた行を知らせる
source: class
judge:
  mode: output
  cases:
    - name: 2行が壊れている
expectError:
  kind: test
reviewed: false
---

## 問題

宝箱で拾った金貨の数を、セーブデータ `save` に1行ずつ書いた。全部を足して出す。壊れた行があっても止まらない。でも、何も言わずに飛ばしているので、金貨が減ったことにだれも気づけない。

壊れた行は、セーブデータの何行目か（1 から数える）と、その中身を出す。できあがりはこうなる。

```text
2行目は読めない: 12O
4行目は読めない: x
金貨 80
```

## ヒント1

今の catch の `{ }` は空。例外を捕まえたあと、何もしていない。

## ヒント2

壊れた行を知らせる文は、例外が起きたときにだけ動く場所に書く。

## ヒント3

catch の中で `println` する。何行目かは `i` から作る。`i` は 0 から数えている。

## 解説

catch の中に、`(i + 1) + "行目は読めない: " + save[i]` を出す行を書く。
空の catch は、例外を**握りつぶす**書き方。止まらないが、何が壊れたのかがだれにも分からない。
`println` を catch の外（`}` の後ろ）に書くと、読めた行まで「読めない」と出る。
