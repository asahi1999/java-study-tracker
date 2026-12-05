---
id: ch08.find-best
rev: 1
type: fill
title: 最高記録を探す
chapter: 8
part: 4
order: 120
concepts: [optional, stream]
minutes: 3
goal: 記録が無い勇者でも止まらない
source: class
stdin: "ミナ\n"
judge:
  mode: output
  cases:
    - name: ミナ
      stdin: "ミナ\n"
    - name: ユウ
      stdin: "ユウ\n"
    - name: 記録の無いリク
      stdin: "リク\n"
reviewed: false
---

## 問題

勇者の名前が1行で入力される。その勇者のいちばん点数の高い記録を探して、`倒した魔物 点数点` の形で出す。記録が1つも無い勇者なら `記録なし` と出す。

`best` は、その勇者の記録を点数の大きい順に並べて、`findFirst()` で最初の1つを取ったもの。`findFirst()` は、流れてきた最初の1つを返す。でも、1つも流れてこないこともある。そこで結果は **Optional**（無いかもしれない値の入れ物。`java.util.Optional`）になる。

- `orElse(代わり)` … 中身があれば中身、無ければ代わりの値
- `map(変える式)` … 中身があれば、Stream の `map` と同じく変える。無ければ空のまま
- `isPresent()` … 中身があるか。`ifPresent(する事)` … 中身があるときだけ、ラムダに渡す
- `Optional.of(x)`・`Optional.empty()` … 自分で作る。`Optional.ofNullable(x)` は、`x` が `null` なら空

今は `text` がいつも `記録なし` になる。`text` の行を書きかえる。入力が `ミナ` のとき、できあがりはこうなる。

```text
ミナ の最高記録: ゴブリン 80点
```

判定では、記録の無い名前でも確かめる。

## ヒント1

`text` は String。`best` は String ではなく、記録（`Log`）の入った Optional。中身の記録を、出す文字列に変えてから取り出す。

## ヒント2

中身の記録を文字列に変えるのが `map`、中身が無いときの代わりを決めるのが `orElse`。`map` の結果も Optional なので、そのままでは String に入らない。

## ヒント3

`best.map(…)` の `( )` には、記録 `l` を受け取って、問題文の形（魔物・空白・点数・「点」）の文字列を返すラムダを渡す。その後ろに、無いときの代わりをつなぐ。

## 解説

`String text = best.map(l -> l.monster() + " " + l.score() + "点").orElse("記録なし");` と書く。中身があれば `map` で文字列に変わり、`orElse` がその文字列を返す。中身が無ければ、`orElse` が `記録なし` を返す。
`orElse` を付けないと、Optional を String に入れようとしてコンパイルエラーになる。`orElse("")` だと、リクのときに何も出ない。
