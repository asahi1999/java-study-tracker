---
id: ch04.heal-cap
rev: 1
type: implement
title: 薬で回復する
chapter: 4
part: 4
order: 110
concepts: [private, instance-method, math-max-min]
minutes: 2
goal: HP が最大を超えない
optional: true
source: class
judge:
  mode: output
  cases:
    - name: 2回の回復
reviewed: false
---

## 問題

勇者の HP は `private` で、外からは変えられない。変えられるのは `damage` と `heal` だけ。

`heal(int amount)` を書く。HP を `amount` だけ増やす。ただし、最大の HP `maxHp` は超えない。`// ここに書く` を書きかえる。できあがりはこうなる。

```text
ユウ HP 18/30
ユウ HP 23/30
ユウ HP 30/30
```

## ヒント1

上の `damage` は、HP が 0 より下にならないようにしている。`heal` は、その逆で上に限りがある。

## ヒント2

18 に 20 を足すと 38。38 と 30 の、どちらを HP にしたいか。

## ヒント3

第1章の `Math.max`・`Math.min` は、2つのうち大きいほう・小さいほうを返す。`if` で書いてもよい。

## 解説

`hp + amount` と `maxHp` の小さいほうを `Math.min` で選び、`hp` に入れる。足した結果が最大より大きければ、最大で止まる。
`private` にしたので、HP が最大を超えないかは、このクラスの中だけ見れば確かめられる。
