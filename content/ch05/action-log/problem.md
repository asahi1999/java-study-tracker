---
id: ch05.action-log
rev: 1
type: implement
title: 魔物の行動ログ
chapter: 5
part: 5
order: 150
concepts: [sealed, record-pattern]
minutes: 3
goal: 魔物の行動が1行ずつ出る
optional: true
source: class
judge:
  mode: output
  cases:
    - name: 5つの行動
reviewed: false
---

## 問題

魔物の1ターンの行動は、3種類のどれか。`sealed interface Action` で、この3つだけに決めてある。

- `Move(Pos to)` … `to` へ動いた
- `Attack(String target, int damage)` … `target` に `damage` のダメージ
- `Wait()` … じっとしている

`describe` の `return "？";` を書きかえて、行動を文字列にして返す。`switch` で種類を見分ける。できあがりはこうなる。

```text
1: じっとしている
2: (2, 1) へ動いた
3: ユウに 3 のダメージ
4: (1, 1) へ動いた
5: ユウに 5 のダメージ
```

## ヒント1

`return switch (a) { ... };` の形にする。`case` には、`Move`・`Attack`・`Wait` の型を書く。

## ヒント2

record のパターンを使うと、`case Move(Pos to) ->` のように、中の値に名前を付けて取り出せる。`( )` の中は、record を書いたときと同じ順・同じ型。

## ヒント3

`Wait` は中に値が無いので、`case Wait w ->` でよい。3種類を全部書くと、`default` は要らない。

## 解説

`case Move(Pos to)`・`case Attack(String target, int damage)`・`case Wait w` の3つの `case` で、それぞれの文字列を返す。
`Action` は sealed なので、1つでも書き忘れるとコンパイルエラーになる。`Attack(int damage, String target)` のように順を入れかえても、型が合わずにエラーになる。
