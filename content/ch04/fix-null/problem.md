---
id: ch04.fix-null
rev: 1
type: fix
title: 空き部屋で止まる
chapter: 4
part: 5
order: 150
concepts: [null-value, array]
minutes: 3
goal: 空き部屋も表示できる
source: class
judge:
  mode: output
  cases:
    - name: 3つの部屋
expectError:
  kind: exception
  dex: null-pointer
  type: java.lang.NullPointerException
reviewed: true
---

## 問題

3つの部屋に、どの魔物がいるかを出す。部屋1には、まだだれもいない。部屋0 の行は出るのに、そのあと例外で止まる。

だれもいない部屋は `部屋1: だれもいない` と出るように直す。できあがりはこうなる。

```text
部屋0: スライム HP 12
部屋1: だれもいない
部屋2: コウモリ HP 6
```

## ヒント1

例外の名前 `NullPointerException` は「`null` の変数で `.` を使った」という意味。`rooms[1]` には何が入っているか。

## ヒント2

`m.name` を読む前に、`m` が `null` かを調べる。`null` との比べ方は `==`。

## ヒント3

だれもいない部屋も、飛ばさずに1行出す。`if` と `else` で、出す行を2通りに分ける。

## 解説

`new Monster[3]` の中身は、最初は全部 `null`。入れていない `rooms[1]` は `null` のままなので、`m.name` で止まる。
`if (m == null)` で先に調べ、`null` なら `だれもいない`、そうでなければ名前と HP を出す。調べるのは、`m.name` を使う前でないと間に合わない。
