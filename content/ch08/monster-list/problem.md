---
id: ch08.monster-list
rev: 1
type: fill
title: 倒した魔物の一覧
chapter: 8
part: 3
order: 90
concepts: [stream, stream-result, method-ref]
minutes: 2
goal: 倒した魔物が1行に並ぶ
source: class
stdin: "ユウ\n"
judge:
  mode: output
  cases:
    - name: ユウ
      stdin: "ユウ\n"
    - name: ミナ
      stdin: "ミナ\n"
    - name: ケン
      stdin: "ケン\n"
reviewed: false
---

## 問題

勇者の名前が1行で入力される。その勇者が倒した魔物を、`, ` でつないで1行で出す。

今は、倒した順に全部が並ぶ。同じ魔物は1回だけにして、名前の順（コウモリ → ゴブリン → スライム）に並べる。`.map(Log::monster)` の行に書き足す。入力が `ユウ` のとき、できあがりはこうなる。

```text
ユウ が倒した魔物: コウモリ, ゴブリン, スライム
```

判定では、別の名前でも確かめる。

## ヒント1

入力が `ユウ` のとき、今は `スライム, ゴブリン, スライム, コウモリ` と並ぶ。直すことは2つある（同じ物を1回にする・並べる）。

## ヒント2

どちらも、カード「流れ作業で絞る Stream」の途中の作業にある。`map` のあとに `.` でつなげば、魔物の名前の流れに効く。

## ヒント3

1つは `distinct`、もう1つは `( )` の中に何も渡さない並べ方。

## 解説

`.map(Log::monster).distinct().sorted()` とつなぐ。`distinct` と `sorted` は、どちらを先にしても同じ結果になる。
`sorted` だけだと `コウモリ, ゴブリン, スライム, スライム` になる。`distinct` だけだと、倒した順のまま。
