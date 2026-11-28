---
id: ch04.to-string
rev: 1
type: fill
title: 魔物の名札
chapter: 4
part: 4
order: 100
concepts: [to-string, private]
minutes: 2
goal: 魔物が名札の形で並ぶ
source: class
judge:
  mode: output
  cases:
    - name: 3体の名札
reviewed: true
---

## 問題

魔物の配列を、`System.out.println(m)` で1体ずつ出す。今は `toString()` が空の文字列を返すので、空の行しか出ない。

`return "";` を書きかえて、魔物を `スライム（HP 12・攻撃 3）` の形で返す。`（` `・` `）` は全角。できあがりはこうなる。

```text
スライム（HP 12・攻撃 3）
コウモリ（HP 6・攻撃 4）
ゴブリン（HP 20・攻撃 5）
```

## ヒント1

`println(m)` は、`m.toString()` が返した文字列を出す。`toString` の中で `println` しなくてよい。

## ヒント2

フィールドは `private` だが、クラスの中からはそのまま使える。`name` と書けば、その魔物の名前。

## ヒント3

`" "` の中に書いたものは、そのままの文字になる。変数の値を入れたいところは `" "` の外に出して、`+` でつなぐ。

## 解説

`toString` は、出したい形の文字列を `return` で返すだけ。出すのは `println` の側。
中で `println` して `""` を返すと、行は出るが、そのあとに空の行も出る。`println(m)` が、返ってきた `""` も出すため。
