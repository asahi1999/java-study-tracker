---
id: ch07.two-catches
rev: 1
type: fill
title: = の無い行
chapter: 7
part: 2
order: 50
concepts: [multi-catch, split]
minutes: 2
goal: = の無い行でも止まらない
source: class
judge:
  mode: output
  cases:
    - name: 4行のセーブデータ
expectError:
  kind: exception
  dex: array-index
  type: java.lang.ArrayIndexOutOfBoundsException
reviewed: true
---

## 問題

セーブデータの1行は `名前=値`。`split("=")` で `=` の前と後ろに分け、値を数にして出す。数字じゃない値は、catch で捕まえている。

ところが、`gold` の行には `=` が無い。この行で例外が起きて、止まる。この例外を捕まえる catch を足して、`gold … = が無い` と出す。できあがりはこうなる。

```text
hp は 30
gold … = が無い
x は 3
y=1O … 数字じゃない
```

## ヒント1

止まったときの例外の名前を見る。それが、足す catch の型。

## ヒント2

catch は、前の catch の `}` のすぐ後ろに続けて書く。`catch (型 e) { ... }` の形。

## ヒント3

出す文字は `line` から作る。`parts` は try の `{ }` の中で作った変数なので、catch の中では使えない。

## 解説

`catch (ArrayIndexOutOfBoundsException e)` を足し、`line + " … = が無い"` を出す。`=` が無いと `parts` は1つだけなので、`parts[1]` がはみ出す。
2つの catch は、どちらも `RuntimeException` の子どうし。親子ではないので、どちらを上に書いても動く。
catch の中で `parts` を使うと、`cannot find symbol` になる。
