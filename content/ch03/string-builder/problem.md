---
id: ch03.string-builder
rev: 1
type: card
title: 文字をためる StringBuilder
chapter: 3
part: 5
order: 140
concepts: [string-builder, split]
minutes: 2
source: compact
reviewed: false
---

## 説明

文字列は、作ったあとで中身を書きかえられない。`+` でつなぐたびに、新しい文字列ができる。少しずつ文字をためるときは、**StringBuilder** を使う。

- `new StringBuilder()` … 空で作る。`new StringBuilder("#.....#")` なら、最初の中身つき
- `append(値)` … 後ろに足す。文字・文字列・数を渡せる
- `length()` … 今の文字の数
- `setCharAt(3, '@')` … 3番（前から4つ目）の文字を置きかえる
- `reverse()` … 前後を逆にする
- `toString()` … 文字列にする。`String` が要るところでは、これで取り出す

文字列の道具も2つ足す。

- `"###/#.#/###".split("/")` … `/` で分けて、文字列の配列 `{"###", "#.#", "###"}` にする
- `String.valueOf(値)`・`Integer.toString(数)` … 値を文字列にする

下のコードは、歩けた方向だけをためて記録にする。`X` は壁に当たった移動。`moves` を `"RXDDX"` に変えてみる。
