---
id: ch07.fix-unreported
rev: 1
type: fix
title: 捕まえ忘れ
chapter: 7
part: 3
order: 110
concepts: [checked-exception, try-catch]
minutes: 3
goal: 壊れたセーブなら、はじめから
source: class
stdin: "-5\n"
judge:
  mode: output
  cases:
    - name: HP 25
      stdin: "25\n"
    - name: HP -5
      stdin: "-5\n"
expectError:
  kind: compile
  dex: unreported-exception
reviewed: false
---

## 問題

セーブデータの HP が入力される。`Hero.load` は、その HP の勇者を作る。HP が 1 より小さいセーブは壊れているので、`BrokenSaveException` を投げる。ところが、コンパイルエラーになる。

壊れたセーブのときは、`セーブが壊れている。はじめから` と出して、HP 30 の勇者で始める。`Hero` のクラスは変えずに直す。

入力が `25` のとき:

```text
HP 25 で始める
```

入力が `-5` のとき:

```text
セーブが壊れている。はじめから
HP 30 で始める
```

## ヒント1

エラーの文は「例外 `BrokenSaveException` が報告されていない。捕まえるか、投げると宣言する必要がある」という意味。

## ヒント2

`Hero.load` には `throws BrokenSaveException` が付いている。検査例外なので、呼ぶ側で何とかする。`main` にも `throws` を書くと、コンパイルは通るが、壊れたセーブで止まってしまう。

## ヒント3

`Hero.load` を呼ぶところを try で囲む。catch の中でも、`hero` に新しい勇者を入れる。`hero` を try の `{ }` の中で作ると、外の `println` からは使えない。

## 解説

`Hero hero;` を try の前に書き、try の中で `hero = Hero.load(hp);`、catch の中でメッセージを出して `hero = new Hero(30);` とする。どちらを通っても `hero` に勇者が入るので、最後の `println` が使える。
`main` に `throws BrokenSaveException` を書くと、入力が `-5` のときに例外で止まる。catch の型を `NumberFormatException` にしても、`BrokenSaveException` は捕まらないので、同じエラーのまま。
