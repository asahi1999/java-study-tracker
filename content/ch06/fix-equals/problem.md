---
id: ch06.fix-equals
rev: 1
type: fix
title: 鍵を持っているのに
chapter: 6
part: 4
order: 140
concepts: [equals-hashcode]
minutes: 3
goal: 持っている鍵で扉が開く
source: class
judge:
  mode: both
  cases:
    - name: 扉と道具屋
expectError:
  kind: test
reviewed: true
---

## 問題

アイテム `Item` は、名前 `name` と強さ `power` を持つ。名前も強さも同じなら、同じアイテムとみなしたい。

持ち物には鍵があるのに、扉の前で `鍵が無い` と出る。道具屋に売った薬も、持ち物から消えない。`Item` に `equals` と `hashCode` を足して直す。できあがりはこうなる（強さの違う剣 `剣(9)` は、別のアイテム）。

```text
扉が開いた
[剣(5), 鍵(0)]
false
```

判定では、`equals` と `hashCode` を直接呼んでも確かめる。

## ヒント1

`contains` と `remove(x)` は `equals` で比べる。`Item` は `equals` を上書きしていないので、`new` で作り直した鍵は別のものになる。

## ヒント2

カード「同じアイテムとは」の形で、`equals` と `hashCode` を足す。カードの薬は回復量の1つだけを比べた。`Item` は名前と強さの2つを比べる。

## ヒント3

2つの比べ方を `&&` でつなぐ。名前は文字列なので `equals`、強さは `==` で比べる。`Objects.hash` には、比べたフィールドを2つとも渡す。

## 解説

`equals` で `o instanceof Item other` を調べ、`name.equals(other.name) && power == other.power` を返す。`hashCode` は `Objects.hash(name, power)`。これで `contains` と `remove` が中身で探す。
`public` を付けないとコンパイルエラー。引数を `Item other` にすると別のメソッドになり、`contains` からは呼ばれない。
名前を `==` で比べると、同じ文字でも別に作った文字列のときに `false` になる（判定の `equals` のテストで落ちる）。
