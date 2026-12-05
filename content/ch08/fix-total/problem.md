---
id: ch08.fix-total
rev: 1
type: fix
title: ラムダの中で足す
chapter: 8
part: 4
order: 110
concepts: [stream, stream-result, lambda]
minutes: 2
goal: 勇者の点数の合計が出る
source: class
stdin: "ユウ\n"
judge:
  mode: output
  cases:
    - name: ユウ
      stdin: "ユウ\n"
    - name: ミナ
      stdin: "ミナ\n"
expectError:
  kind: compile
  dex: effectively-final
reviewed: false
---

## 問題

勇者の名前が1行で入力される。その勇者の点数の合計を出したい。`forEach` のラムダの中で `total` に足していったら、コンパイルエラーになった。

直して、合計を出す。入力が `ユウ` のとき、できあがりはこうなる。

```text
ユウ の合計 170点
```

判定では、別の名前でも確かめる。

## ヒント1

エラーの文は「ラムダの中から使う、外のローカル変数は、あとで変わってはいけない」という意味。`total` は、ラムダの中で `+=` で変わる。

## ヒント2

ラムダの中で外の変数に足すのは、やめる。合計は、Stream の最後の作業で作れる（カード「流れ作業で絞る Stream」）。

## ヒント3

`logs.stream()` から、その勇者の記録だけを通し、点数の `int` の流れに変えて、合計を取る。その結果を `total` に入れる。

## 解説

`int total = logs.stream().filter(l -> l.hero().equals(name)).mapToInt(Log::score).sum();` にして、`forEach` の部分を消す。外の変数を書きかえないので、エラーが消える。
`total` を `final` にしても、`+=` で変えるので別のエラーになる。`forEach` を消さずに、`total` をラムダの中で作ると、`println` の行から `total` が見えなくなる。
`name` は入れ直していないので、ラムダの中から読んでよい。
