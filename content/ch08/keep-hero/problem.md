---
id: ch08.keep-hero
rev: 1
type: fill
title: 1人の記録だけ残す
chapter: 8
part: 1
order: 30
concepts: [lambda, list-lambda, string-equals]
minutes: 2
goal: 選んだ勇者の記録だけが残る
source: class
stdin: "ミナ\n"
judge:
  mode: output
  cases:
    - name: ミナ
      stdin: "ミナ\n"
    - name: ユウ
      stdin: "ユウ\n"
reviewed: false
---

## 問題

勇者の名前が1行で入力される。冒険の記録 `logs` から、その勇者の記録だけを残して出す。

今は `logs.removeIf(l -> false);` なので、何も消えない。ラムダを書きかえる。入力が `ミナ` のとき、できあがりはこうなる。

```text
ミナ ゴブリン 80点
ミナ スライム 50点
```

判定では、別の名前でも確かめる。

## ヒント1

`removeIf` は、ラムダが `true` を返した物を消す。残したいのは、名前が `name` と同じ記録。

## ヒント2

文字列が同じかどうかは `==` ではなく `equals` で調べる（第2章）。入力から読んだ文字列は、中身が同じでも `==` では `false` になる。

## ヒント3

「名前が `name` と同じでない」ときに `true` を返す。`equals` の結果の前に `!` を付ける。

## 解説

ラムダを `l -> !l.hero().equals(name)` にすると、ほかの勇者の記録が消えて、`name` の記録だけ残る。
`!` を付け忘れると、逆に `name` の記録だけが消える。`l.hero() != name` は、中身が同じでも別の文字列なので、全部が消える。
