---
id: ch03.fix-out-of-range
rev: 1
type: fix
title: 配列のはみ出し
chapter: 3
part: 1
order: 30
concepts: [array, for]
minutes: 2
goal: 松明の列が最後まで描ける
easy: true
source: compact
render: tiles
judge:
  mode: output
  cases:
    - name: 松明の列
expectError:
  kind: exception
  dex: array-index
  type: java.lang.ArrayIndexOutOfBoundsException
reviewed: true
---

## 問題

配列 `row` の中身を、前から順に描きたい。絵は出るのに、最後に例外（動いている途中のエラー）で止まる。直す。できあがりはこうなる。

```text
#.*.*.#
```

## ヒント1

例外の名前 `ArrayIndexOutOfBoundsException` は「配列の番号がはみ出した」という意味。配列を `[ ]` で読んでいるのは、`row[i]` の1か所だけ。

## ヒント2

`row` の中身は7つ。使える番号は 0〜6。ループの最後の回で、`i` はいくつになるか。

## ヒント3

`<=` は「以下」。ループの条件を、`i` が 6 のあとで止まる形にする。

## 解説

番号は 0 から始まるので、最後の番号は `row.length - 1`（6）。`i <= row.length` だと、`i` が 7 の回も動いて、はみ出す。
`i < row.length` にすると、7 になったところでループが終わる。
