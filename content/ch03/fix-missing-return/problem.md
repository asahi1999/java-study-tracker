---
id: ch03.fix-missing-return
rev: 1
type: fix
title: return が足りない
chapter: 3
part: 3
order: 100
concepts: [return, method, compile-error]
minutes: 2
goal: 壁の数が数えられる
source: compact
judge:
  mode: output
  cases:
    - name: 壁の数
expectError:
  kind: compile
  dex: missing-return
reviewed: false
---

## 問題

1マスが壁 `#` かどうかを返すメソッド `isWall` を作り、列の中の壁を数えたい。ところが、コンパイルエラーで止まる。直す。できあがりはこうなる。

```text
壁は 2 マス
```

## ヒント1

エラーの行の番号を見る。`isWall` の最後の `}` を指している。`missing return statement` は「`return` しないまま終わる道がある」という意味。

## ヒント2

`tile` が `#` でないときは、`if` の中に入らずに、そのまま最後の `}` に着く。そのとき返す値が決まっていない。

## ヒント3

壁でないときに返す値を、`if` の `{ }` の後ろで `return` する。

## 解説

`boolean` を返すメソッドは、どの道を通っても最後に `return` に着く必要がある。`if` の中だけでは、条件が false の道で返す値が無い。
`if` の後ろに壁でないときの `return` を足すと、両方の道で値が決まる。
